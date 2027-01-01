# The DNS records are in Cloudflare and are added by hand (infra/README.md, "Domain").

locals {
  domain     = "unorma.com.ua"
  www_domain = "www.${local.domain}"
}

# A resource, not a data source: a data source is read on every plan, and the role of the automatic deploy has no
# rights in ACM.
resource "aws_acm_certificate" "site" {
  provider = aws.us_east_1

  domain_name               = local.domain
  subject_alternative_names = [local.www_domain]
  key_algorithm             = "RSA_2048"
  validation_method         = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

# Creates nothing in AWS, only waits until the certificate is issued.
resource "aws_acm_certificate_validation" "site" {
  provider = aws.us_east_1

  certificate_arn = aws_acm_certificate.site.arn
}
