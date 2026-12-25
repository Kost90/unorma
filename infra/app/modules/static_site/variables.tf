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
