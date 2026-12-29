# Backend blocks accept literals only. The bucket is created by infra/bootstrap.
terraform {
  backend "s3" {
    bucket              = "unorma-tfstate-117070723012"
    key                 = "bootstrap/terraform.tfstate"
    region              = "eu-central-1"
    encrypt             = true
    use_lockfile        = true
    allowed_account_ids = ["117070723012"]
  }
}
