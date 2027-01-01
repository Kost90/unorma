output "bucket_name" {
  description = "Name of the S3 bucket to upload the site to."
  value       = aws_s3_bucket.site.bucket
}

output "distribution_id" {
  description = "CloudFront distribution ID, needed for cache invalidations."
  value       = aws_cloudfront_distribution.site.id
}

output "distribution_arn" {
  description = "ARN of the CloudFront distribution."
  value       = aws_cloudfront_distribution.site.arn
}

output "domain_name" {
  description = "The *.cloudfront.net domain of the distribution, without https://."
  value       = aws_cloudfront_distribution.site.domain_name
}
