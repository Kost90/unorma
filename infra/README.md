# Infrastructure

Terraform for AWS account `117070723012`, region `eu-central-1`. Each stack is its own Terraform project
with its own state:

| Stack            | What it manages                       | State key                     |
| ---------------- | ------------------------------------- | ----------------------------- |
| `bootstrap/`     | the S3 bucket for all Terraform state | `bootstrap/terraform.tfstate` |
| `app/envs/prod/` | the production site, API, ЄДР table   | `app/prod/terraform.tfstate`  |

`app/modules/` holds the building blocks. They have no state and are never applied on their own:

- `static_site`: a private S3 bucket behind CloudFront;
- `lambda_function`: a Node.js function on arm64 with its role, logs and Function URL;
- `dynamodb_table`: a provisioned table with string keys `PK` and `SK`.

State lives in the bucket `unorma-tfstate-117070723012`: versioned, encrypted (SSE-S3), closed to public
access, TLS only. Locking uses a `.tflock` file next to the state (`use_lockfile`), so there is no DynamoDB
table.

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
The pre-commit hook and CI check the formatting; only CI runs `validate`. CI has no access to AWS, so `plan`
and `apply` are run locally.

After a provider upgrade (`terraform init -upgrade`), record the checksums for macOS and Linux and commit
`.terraform.lock.hcl`:

```sh
terraform providers lock -platform=darwin_arm64 -platform=linux_amd64
```

The API URL is public and has no per-IP limit yet.

## Upload the site

The site must be a static export (`output: "export"` in `apps/web/next.config.ts`, not set yet), built into
`apps/web/out`. From `infra/app/envs/prod`:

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

## Lambda concurrency

The account quota is 10 parallel executions, so nothing can be reserved: AWS rejects it. After the quota is
raised, set `api_reserved_concurrency` in `envs/prod/variables.tf`. To ask for the increase:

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
