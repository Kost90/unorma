# Infrastructure

Terraform for AWS account `117070723012`, region `eu-central-1` (only the CloudFront certificate is in `us-east-1`).
Each stack is its own Terraform project with its own state:

| Stack            | What it manages                       | State key                     |
| ---------------- | ------------------------------------- | ----------------------------- |
| `bootstrap/`     | the S3 bucket for all Terraform state | `bootstrap/terraform.tfstate` |
| `app/envs/prod/` | the production site and API           | `app/prod/terraform.tfstate`  |

`app/modules/` holds the building blocks. They have no state and are never applied on their own:

- `static_site`: a private S3 bucket behind CloudFront;
- `lambda_function`: a Node.js function on arm64 with its role, logs and Function URL.

State lives in the bucket `unorma-tfstate-117070723012`: versioned, encrypted (SSE-S3), closed to public
access, TLS only. Locking uses a `.tflock` file next to the state (`use_lockfile`), so there is no DynamoDB
table.

## Automatic deploy

A merge to `main` deploys the API code and the site: `ci.yml` calls `.github/workflows/deploy.yml` after `CI OK` is green.
GitHub gets short-lived AWS credentials through OIDC for the role `unorma-prod-github-deploy` (`github_deploy.tf`); there
are no AWS keys in GitHub. The role can only update the API function, the files of the site and the state.

The plan runs with `-refresh=false`, but the AWS provider still reads some resources, such as a DynamoDB table. If the plan
fails with `AccessDenied` after you add a resource, give the role that one read right in `github_deploy.tf`.

The deploy stops, without changing anything, when:

- the plan changes more than the code and `APP_VERSION` of the API. Apply the infrastructure by hand ("Daily use");
- there are migrations newer than the deployed version. Apply them ("Migrate the production database").

Do either one before the merge where possible, from the branch that will be merged; a migration must also work with
the old code, which is still running. If the branch has both, migrate first: a manual `apply` makes the branch the deployed
version, and the deploy no longer sees its migrations as new.

To start a stopped deploy, use Actions, Deploy, Run workflow, branch `main`. After a migration also tick "All new migrations
are applied to production", or it stops again. Before that check that nobody has merged another migration.

The deploy does not notice a changed `classifier.json` or `single-tax-rules.json`. Load them by hand with `pnpm db-import`
and `pnpm db-import-rules` ("Migrate the production database"). Until both are loaded, `/mapping` answers with status 500.

If the deploy fails at "Check the API" or later, the new API is already live and the site is still old; nothing is rolled
back. Fix the cause, for example a missing secret, and choose "Re-run failed jobs", or roll back.

Before a manual `plan` take the latest `main` and build the API again: an older checkout would bring the old code back.
Merge with a merge commit, not a squash: after a manual deploy from a branch the check for migrations needs its commit
in the history of `main`.

To roll back, revert the pull request on GitHub and merge the revert. Two cases need more:

- the pull request had a migration: restore its files in `packages/db/migrations` in the revert, or CI fails. The database
  stays migrated, so also keep the matching changes in `packages/db/schema`;
- it changed the infrastructure: apply the reverted code by hand, as for any other change in `infra/`.

## Daily use

Needs Terraform 1.17 or newer and AWS credentials for the account. Choose the profile with `AWS_PROFILE`; a
profile for another account is rejected (`allowed_account_ids`).

```sh
aws login    # when the session has expired

pnpm --filter @unorma/api build \
  && cd infra/app/envs/prod \
  && terraform init \
  && terraform plan -var "app_version=$(git rev-parse --short HEAD)" -out=app.tfplan
```

`plan` zips the Lambda code from `apps/api/dist` as it is, so always build first; `&&` stops at a failed build.
Deploy from a clean, committed tree, otherwise `app_version` names the wrong code. Read the plan, then apply it:

```sh
terraform apply app.tfplan
```

Before a commit: `terraform fmt -recursive infra` from the repo root, and `terraform validate` in the stack.
The pre-commit hook and CI check the formatting; only CI runs `validate`. The checks in CI have no access to AWS, and
the automatic deploy releases only code, so `plan` and `apply` for the infrastructure are run locally.

After a provider upgrade (`terraform init -upgrade`), record the checksums for macOS and Linux and commit
`.terraform.lock.hcl`:

```sh
terraform providers lock -platform=darwin_arm64 -platform=linux_amd64
```

The API URL is public. The API limits requests per IP, but each running instance counts on its own, so the limit only
slows down a single client. "Lambda concurrency" below explains what caps the cost.

## Upload the site

The automatic deploy does this. By hand: the site is a static export, built into `apps/web/out` with
`pnpm --filter @unorma/web build`. From `infra/app/envs/prod`:

```sh
OUT=../../../../apps/web/out
BUCKET="s3://$(terraform output -raw site_bucket_name)"

aws s3 sync "$OUT/_next/static" "$BUCKET/_next/static" \
    --cache-control "public, max-age=31536000, immutable" \
  && aws s3 sync "$OUT" "$BUCKET" --exclude "_next/static/*" --delete --cache-control "no-cache" \
  && aws cloudfront create-invalidation --paths "/*" \
    --distribution-id "$(terraform output -raw site_distribution_id)"
```

The hashed files in `_next/static` go first and the old ones stay: a tab opened before the deploy still loads
them. They take little space, so cleaning up is optional.

Clean up only from the same `apps/web/out` that is live now, some days after its deploy and with no build in
between. A newer build has other file names, and the cleanup would delete scripts the live site still needs. If
`out` has been rebuilt, deploy it in full first and clean up from it some days later. With `OUT` and `BUCKET`
set as above, look at the list first, then run the command again without `--dryrun`:

```sh
aws s3 sync "$OUT/_next/static" "$BUCKET/_next/static" --delete \
  --cache-control "public, max-age=31536000, immutable" --dryrun
```

## Domain

The site opens at `https://unorma.com.ua`; `www.unorma.com.ua` and the `*.cloudfront.net` address redirect there. The DNS
is in Cloudflare and its records are added by hand, all with the proxy off ("DNS only"): ACM must see its records, and
CloudFront already is the CDN. Cloudflare allows a CNAME at `@`; many other DNS providers do not.

| Type  | Name                                                 | Target                                           |
| ----- | ---------------------------------------------------- | ------------------------------------------------ |
| CNAME | `@`                                                  | `terraform output -raw site_cloudfront_domain`   |
| CNAME | `www`                                                | the same                                         |
| CNAME | two names that start with `_`, one per domain name   | `terraform output certificate_validation_records` |

Never delete the last two: ACM needs them every time it renews the certificate. The certificate is in `us-east-1`, the only
region CloudFront accepts.

Another domain name means a new certificate. `apply` then waits until its validation record is in Cloudflare: take the
record from the ACM console in `us-east-1` while it waits.

The domain must also be in the hostname list of the Turnstile widget in Cloudflare, or the site cannot check codes or send
the lead form.

## Secrets

Secrets live in Parameter Store (`eu-central-1`) and are created by hand. Terraform knows only their names: it
passes them to the Lambda as environment variables and lets its role read exactly these parameters. Never read
them with `data "aws_ssm_parameter"`: the values would end up in the state.

| Parameter                              | Environment variable with its name |
| -------------------------------------- | ---------------------------------- |
| `/unorma/prod/anthropic-api-key`       | `ANTHROPIC_API_KEY_PARAM`          |
| `/unorma/prod/gemini-api-key`          | `GEMINI_API_KEY_PARAM`             |
| `/unorma/prod/langfuse-public-key`     | `LANGFUSE_PUBLIC_KEY_PARAM`        |
| `/unorma/prod/langfuse-secret-key`     | `LANGFUSE_SECRET_KEY_PARAM`        |
| `/unorma/prod/database-url`            | `DATABASE_URL_PARAM`               |
| `/unorma/prod/telegram-bot-token`      | `TELEGRAM_BOT_TOKEN_PARAM`         |
| `/unorma/prod/telegram-webhook-secret` | `TELEGRAM_WEBHOOK_SECRET_PARAM`    |
| `/unorma/prod/turnstile-secret-key`    | `TURNSTILE_SECRET_KEY_PARAM`       |

Create each one in the console (Systems Manager, Parameter Store), so that the value stays out of the shell
history: tier Standard, type SecureString, the default key `alias/aws/ssm`. With another key the role would
also need `kms:Decrypt`. Check the names and types, without the values:

```sh
aws ssm describe-parameters --region eu-central-1 \
  --parameter-filters "Key=Name,Option=BeginsWith,Values=/unorma/prod/" \
  --query "Parameters[].[Name,Type,KeyId]" --output table
```

To add a secret, create the parameter and add its name to `secret_parameters` in `envs/prod/main.tf`,
then plan and apply. For the API to read it, also add the key to `SecretsSchema` in `apps/api/config/load-config.ts`.

The API reads the keys of `SecretsSchema` (`DATABASE_URL`, `TURNSTILE_SECRET_KEY` and `TELEGRAM_WEBHOOK_SECRET` so far) once per cold start. Create their parameters
before the deploy: if one is missing or invalid, the whole API fails to start, `/health` included, and the log
names the key. Running instances keep the old value after a parameter changes.

After changing a value, replace the running instances. Terraform does not see the new value, so a deploy of the same
commit changes nothing. Build and plan as in "Daily use", but add a suffix to the version, then apply:

```sh
terraform plan -var "app_version=$(git rev-parse --short HEAD)-r1" -out=app.tfplan
```

For the next change on the same commit use `-r2`, and so on. `GET /health` shows the version that is running.

The database URL is the pooled connection string of the Neon branch `main` (`-pooler` in the host): the Lambda
opens many short connections.

## Telegram bot

Telegram sends the updates of `@unorma_bot` to `POST /telegram` only after `setWebhook`. Without it people press Start and
nothing happens. Call it once, after the first deploy with this route, when `GET /health` shows the new version. Later
deploys do not reset it.

The secret (`/unorma/prod/telegram-webhook-secret`) is our own random string, not the token of the bot: 32 to 256 characters
from `A-Z`, `a-z`, `0-9`, `_` and `-`. In PowerShell, from `infra/app/envs/prod`:

```powershell
$token = aws ssm get-parameter --region eu-central-1 --name /unorma/prod/telegram-bot-token --with-decryption --query Parameter.Value --output text
$secret = aws ssm get-parameter --region eu-central-1 --name /unorma/prod/telegram-webhook-secret --with-decryption --query Parameter.Value --output text
$body = @{
  url             = "$(terraform output -raw api_url)telegram"
  secret_token    = $secret
  allowed_updates = @("message", "my_chat_member")
  max_connections = 1
} | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "https://api.telegram.org/bot$token/setWebhook" -ContentType "application/json" -Body $body
(Invoke-RestMethod "https://api.telegram.org/bot$token/getWebhookInfo").result
Remove-Variable token, secret, body
```

The last result must show the API URL with `/telegram` and no `last_error_message`. `max_connections` is low on purpose: the
bot shares the quota of parallel executions with the site ("Lambda concurrency").

Call `setWebhook` again when:

- the secret changes: first change the parameter and replace the running instances ("Secrets"). Until the call every update
  gets 401, and Telegram repeats it;
- the URL of the API changes.

A bot has only one webhook, so use another bot for local development.

## Migrate the production database

Run the migration on `dev` first (`pnpm db-migrate`). Then, from the repo root in PowerShell:

```powershell
$env:MIGRATION_DATABASE_URL = (aws ssm get-parameter --region eu-central-1 --name /unorma/prod/database-url --with-decryption --query Parameter.Value --output text).Replace('-pooler','')
pnpm db-migrate
Remove-Item Env:MIGRATION_DATABASE_URL
```

The first line takes the URL from Parameter Store and makes it a direct one, which migrations need. The value
stays out of the shell history. Do not skip the last line: until the variable is gone, `pnpm db-migrate`,
`pnpm db-import` and `pnpm db-import-rules` in this window go to production without asking. Check the output: it must say
`(MIGRATION_DATABASE_URL)`. If it says `(DEV_DATABASE_URL)`, the first line failed, most often because the AWS
session has expired, and the command went to `dev`.

To load the КВЕД and NACE codes, run `pnpm db-import` in the same way, after the migration and after a run on `dev`. It
prints the same source name. Then load the single-tax rules with `pnpm db-import-rules`, also after a run on `dev`. A version
that is already loaded cannot be edited: you can only set its `validTo` or replace it with a new version.

## Destroy

This deletes the site, its certificate and the API with its logs. The parameters in Parameter Store stay. The
next `apply` creates new URLs and a new certificate: point `@` and `www` in Cloudflare at the new
`site_cloudfront_domain`, put the new API URL in `apps/web/.env.production`, and check the validation records ("Domain").

Build the API first, as in "Daily use", then run the steps one at a time from `infra/app/envs/prod`.

1. Empty the site bucket: S3 does not delete a bucket with files in it.

   ```sh
   aws s3 rm "s3://$(terraform output -raw site_bucket_name)" --recursive
   ```

2. Read the list of resources before you answer `yes`.

   ```sh
   terraform destroy -var "app_version=$(git rev-parse --short HEAD)"
   ```

## Lambda concurrency

The number of parallel executions caps the Lambda bill under a flood of requests: AWS answers the rest with 429 without
running the code. The account quota is 10, and for now it is that cap; nothing can be reserved, AWS rejects it. A higher
quota removes the cap, so set `api_reserved_concurrency` in `envs/prod/variables.tf` and apply as soon as the quota is
raised. To ask for the increase:

```sh
aws service-quotas request-service-quota-increase --region eu-central-1 \
  --service-code lambda --quota-code L-B99A9384 --desired-value 1000
```

## New stack

A new stack is a new folder with a copy of `versions.tf`, `providers.tf` and `backend.tf`. Change `key` in
`backend.tf` and the `Stack` or `Environment` tag: two stacks with the same key would overwrite each other's state.

## Stuck lock

If Terraform was killed, the next run fails with "Error acquiring the state lock" and prints the lock ID.
Make sure nobody else is running Terraform, then, in the folder of that stack:

```sh
terraform force-unlock <LOCK_ID>
```

## Restore an older state

Old versions are kept for 90 days, and the 10 most recent ones for longer. Make sure nobody is running
Terraform, find the version, and copy it over the current one. The example is for `app/envs/prod`; for another
stack replace `app/prod/terraform.tfstate` with its state key everywhere:

```sh
aws s3api list-object-versions --region eu-central-1 \
  --bucket unorma-tfstate-117070723012 --prefix app/prod/terraform.tfstate \
  --query "Versions[?Key=='app/prod/terraform.tfstate'].[VersionId,LastModified,IsLatest,Size]" --output table

aws s3api copy-object --region eu-central-1 \
  --bucket unorma-tfstate-117070723012 --key app/prod/terraform.tfstate \
  --copy-source "unorma-tfstate-117070723012/app/prod/terraform.tfstate?versionId=<VERSION_ID>"
```

Then check that a plan proposes nothing unexpected. For `bootstrap` that is `terraform plan`. For
`app/envs/prod` check out the deployed commit (`GET /health` reports it) and run the build and plan command from
"Daily use".

A change of the Lambda in that plan means one of two things. If `APP_VERSION` changes, you are on the wrong
commit. If only `source_code_hash` changes and the restored state is older than the last code deploy, that is
expected and safe to apply: Terraform takes this hash from the state, not from AWS. Otherwise the build is stale.

## Creating the bucket from scratch

Already done for this account; needed only for a new one (change the account ID in every `providers.tf`,
`backend.tf` and in `bootstrap/main.tf` first). The bucket cannot hold its own state before it exists, so the
first apply uses a local state, which is then moved to S3. Run the steps one at a time.

1. Create the bucket with a local state. `backend_override.tf` is ignored by git. `-reconfigure` makes
   Terraform forget a backend recorded earlier in `.terraform/`, so the state of the old account is not
   copied.

   ```sh
   cd infra/bootstrap
   printf 'terraform {\n  backend "local" {}\n}\n' > backend_override.tf
   terraform init -reconfigure
   terraform plan -out=bootstrap.tfplan
   terraform apply bootstrap.tfplan
   ```

2. Move the state to S3. Answer `yes` when Terraform asks to copy it.

   ```sh
   rm backend_override.tf
   terraform init -migrate-state
   ```

3. Check the state in S3: the list must show the bucket resources, and the plan must say "No changes".

   ```sh
   terraform state list
   terraform plan
   ```

4. Only if both checks pass, delete the local files. Until then `terraform.tfstate` is the only good copy.

   ```sh
   rm terraform.tfstate* bootstrap.tfplan
   ```

5. Connect the other stacks to the new bucket: run `terraform init -reconfigure` in `infra/app/envs/prod`.
