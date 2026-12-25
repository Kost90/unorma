data "aws_caller_identity" "current" {}

locals {
  name = "unorma-prod"
}

module "site" {
  source = "../../modules/static_site"

  name = "${local.name}-site"
  # The account ID makes the name globally unique.
  bucket_name = "${local.name}-site-${data.aws_caller_identity.current.account_id}"
}

# A copy of the ЄДР. The key design is described in CLAUDE.md, "Data storage".
module "edr_table" {
  source = "../../modules/dynamodb_table"

  name           = "${local.name}-edr"
  read_capacity  = var.edr_read_capacity
  write_capacity = var.edr_write_capacity
}

module "api" {
  source = "../../modules/lambda_function"

  name       = "${local.name}-api"
  source_dir = "${path.root}/../../../../apps/api/dist" # `pnpm --filter @unorma/api build`
  handler    = "handler.handler"

  reserved_concurrency = var.api_reserved_concurrency

  environment = {
    APP_VERSION = var.app_version
  }

  # Read only: the import script writes to the table with its own credentials. No dynamodb:Scan.
  policy_statements = [
    {
      sid       = "ReadEdr"
      actions   = ["dynamodb:GetItem", "dynamodb:BatchGetItem", "dynamodb:Query"]
      resources = [module.edr_table.table_arn]
    },
  ]

  # Public: a browser cannot sign requests for AWS_IAM. There is no per-IP limit yet.
  # TODO: add one (CloudFront + WAF, or a counter in the API) before the routes do real work.
  url_auth_type = "NONE"

  cors = {
    allow_origins = ["https://${module.site.domain_name}"]
    allow_methods = ["GET", "POST"]
    allow_headers = ["content-type"]
  }
}
