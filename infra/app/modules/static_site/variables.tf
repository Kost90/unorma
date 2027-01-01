variable "name" {
  description = "Name prefix of the CloudFront resources, e.g. \"unorma-prod-site\"."
  type        = string
}

variable "bucket_name" {
  description = "Globally unique name of the S3 bucket with the site files."
  type        = string
}

variable "price_class" {
  description = "CloudFront price class. PriceClass_100 covers Europe and North America and is the cheapest."
  type        = string
  default     = "PriceClass_100"
}

variable "domain_name" {
  description = "Main domain of the site, without https://."
  type        = string
}

variable "redirect_domain_names" {
  description = "Other domains, such as www. Like the *.cloudfront.net one, they redirect to domain_name."
  type        = list(string)
  default     = []
}

variable "certificate_arn" {
  description = "Issued ACM certificate from us-east-1 that covers domain_name and redirect_domain_names."
  type        = string
}
