locals {
  # Fail early when AWS_PROFILE points at another account.
  allowed_account_ids = ["117070723012"]

  default_tags = {
    Project     = "unorma"
    Environment = "prod"
    ManagedBy   = "terraform"
    Stack       = "app"
  }
}

provider "aws" {
  region              = "eu-central-1"
  allowed_account_ids = local.allowed_account_ids

  default_tags {
    tags = local.default_tags
  }
}

# CloudFront takes ACM certificates only from us-east-1.
provider "aws" {
  alias               = "us_east_1"
  region              = "us-east-1"
  allowed_account_ids = local.allowed_account_ids

  default_tags {
    tags = local.default_tags
  }
}
