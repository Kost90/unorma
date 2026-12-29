output "site_url" {
  description = "Public URL of the site."
  value       = "https://${module.site.domain_name}"
}

output "site_bucket_name" {
  description = "S3 bucket to upload the site to."
  value       = module.site.bucket_name
}

output "site_distribution_id" {
  description = "CloudFront distribution ID, for cache invalidations."
  value       = module.site.distribution_id
}

output "api_url" {
  description = "Public URL of the API, with a trailing slash."
  value       = module.api.function_url
}

output "edr_table_name" {
  description = "DynamoDB table with the ЄДР data."
  value       = module.edr_table.table_name
}
