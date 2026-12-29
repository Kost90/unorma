provider "aws" {
  region = "eu-central-1"

  # Fail early when AWS_PROFILE points at another account.
  allowed_account_ids = ["117070723012"]

  default_tags {
    tags = {
      Project     = "unorma"
      Environment = "prod"
      ManagedBy   = "terraform"
      Stack       = "app"
    }
  }
}
