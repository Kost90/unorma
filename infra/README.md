# Infrastructure

Terraform for AWS account `117070723012`, region `eu-central-1`. Each folder is its own Terraform project
(stack) with its own state:

| Stack        | What it manages                             | State key                     |
| ------------ | ------------------------------------------- | ----------------------------- |
| `bootstrap/` | the S3 bucket for all Terraform state       | `bootstrap/terraform.tfstate` |
| `app/`       | the product infrastructure (empty for now)  | `app/terraform.tfstate`       |

State lives in the bucket `unorma-tfstate-117070723012`: versioned, encrypted (SSE-S3), closed to public
access, TLS only. Locking uses a `.tflock` file next to the state (`use_lockfile`), so there is no DynamoDB
table.

## Daily use

Needs Terraform 1.17 or newer and AWS credentials for the account. Choose the profile with `AWS_PROFILE`; a
profile for another account is rejected (`allowed_account_ids`).

```sh
aws sso login                 # when the session has expired
cd infra/app
terraform init
terraform plan -out=app.tfplan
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

A new stack is a new folder with a copy of `versions.tf`, `providers.tf` and `backend.tf`. Change `key` in
`backend.tf` and the `Stack` tag: two stacks with the same key would overwrite each other's state.

## Stuck lock

If Terraform was killed, the next run fails with "Error acquiring the state lock" and prints the lock ID.
Make sure nobody else is running Terraform, then, in the folder of that stack:

```sh
terraform force-unlock <LOCK_ID>
```

## Restore an older state

Old versions are kept for 90 days, and the 10 most recent ones for longer. Make sure nobody is running
Terraform, find the version, and copy it over the current one. The example is for `app`; for another stack
replace `app/terraform.tfstate` with its state key everywhere:

```sh
aws s3api list-object-versions --region eu-central-1 \
  --bucket unorma-tfstate-117070723012 --prefix app/terraform.tfstate \
  --query "Versions[?Key=='app/terraform.tfstate'].[VersionId,LastModified,IsLatest,Size]" --output table

aws s3api copy-object --region eu-central-1 \
  --bucket unorma-tfstate-117070723012 --key app/terraform.tfstate \
  --copy-source "unorma-tfstate-117070723012/app/terraform.tfstate?versionId=<VERSION_ID>"
```

Then run `terraform plan` and check that it proposes nothing unexpected.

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

5. Connect the other stacks to the new bucket: run `terraform init -reconfigure` in `infra/app`.
