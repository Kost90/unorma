data "aws_caller_identity" "current" {}

data "aws_region" "current" {}

locals {
  name = "unorma-prod"

  # Environment variable => name of a SecureString parameter, created by hand (infra/README.md, "Secrets").
  # Names only: an aws_ssm_parameter data source would store the values in the Terraform state.
  secret_parameters = {
    ANTHROPIC_API_KEY_PARAM       = "/unorma/prod/anthropic-api-key"
    GEMINI_API_KEY_PARAM          = "/unorma/prod/gemini-api-key"
    LANGFUSE_PUBLIC_KEY_PARAM     = "/unorma/prod/langfuse-public-key"
    LANGFUSE_SECRET_KEY_PARAM     = "/unorma/prod/langfuse-secret-key"
    DATABASE_URL_PARAM            = "/unorma/prod/database-url"
    TELEGRAM_BOT_TOKEN_PARAM      = "/unorma/prod/telegram-bot-token"
    TELEGRAM_WEBHOOK_SECRET_PARAM = "/unorma/prod/telegram-webhook-secret"
    TURNSTILE_SECRET_KEY_PARAM    = "/unorma/prod/turnstile-secret-key"
  }
}

module "site" {
  source = "../../modules/static_site"

  name = "${local.name}-site"
  # The account ID makes the name globally unique.
  bucket_name = "${local.name}-site-${data.aws_caller_identity.current.account_id}"
}

# A copy of the ЄДР. Not used yet: the import is postponed (CLAUDE.md, "MVP scope").
# The key design is described in CLAUDE.md, "Data storage".
module "edr_table" {
  source = "../../modules/dynamodb_table"

  name           = "${local.name}-edr"
  read_capacity  = var.edr_read_capacity
  write_capacity = var.edr_write_capacity

  deletion_protection = var.edr_deletion_protection
}

module "api" {
  source = "../../modules/lambda_function"

  name       = "${local.name}-api"
  source_dir = "${path.root}/../../../../apps/api/dist" # `pnpm --filter @unorma/api build`
  handler    = "handler.handler"

  reserved_concurrency = var.api_reserved_concurrency

  environment = merge(
    { APP_VERSION = var.app_version },
    local.secret_parameters,
  )

  policy_statements = [
    # Read only: the import script writes to the table with its own credentials. No dynamodb:Scan.
    {
      sid       = "ReadEdr"
      actions   = ["dynamodb:GetItem", "dynamodb:BatchGetItem", "dynamodb:Query"]
      resources = [module.edr_table.table_arn]
    },
    # Exactly these parameters. No kms:Decrypt: the default key alias/aws/ssm does not need it.
    {
      sid     = "ReadSecrets"
      actions = ["ssm:GetParameter", "ssm:GetParameters"]
      resources = [
        for name in values(local.secret_parameters) :
        "arn:aws:ssm:${data.aws_region.current.region}:${data.aws_caller_identity.current.account_id}:parameter${name}"
      ]
    },
  ]

  # Public: a browser cannot sign requests for AWS_IAM. The per-IP limit in the API is kept per instance and only
  # slows down a single client; the concurrency limit caps the cost.
  # TODO: put CloudFront + WAF in front and switch to AWS_IAM before the public launch. Then sourceIp is the address of
  # CloudFront, so the limit must read the client IP from a header that CloudFront sets. The site must send the SHA-256
  # of every POST body in x-amz-content-sha256, and CORS must allow that header.
  url_auth_type = "NONE"

  # The only CORS in production. The API adds its own only in dev.ts: two sets of headers break the browser.
  cors = {
    allow_origins = ["https://${module.site.domain_name}"]
    allow_methods = ["GET", "POST"]
    allow_headers = ["content-type", "x-turnstile-token"]
  }
}
