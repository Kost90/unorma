output "site_url" {
  description = "Public URL of the site."
  value       = "https://${local.domain}"
}

output "site_cloudfront_domain" {
  description = "Target of the CNAME records of the domain."
  value       = module.site.domain_name
}

output "certificate_validation_records" {
  description = "CNAME records that prove the ownership of the domain. ACM also needs them to renew the certificate."
  value = {
    for option in aws_acm_certificate.site.domain_validation_options :
    option.domain_name => {
      name  = option.resource_record_name
      type  = option.resource_record_type
      value = option.resource_record_value
    }
  }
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
