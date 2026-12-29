# The role that .github/workflows/deploy.yml assumes. It can only update what already exists: the owner applies all other
# changes by hand (infra/README.md, "Automatic deploy").

locals {
  # GitHub puts the immutable IDs of the owner and the repository into the token, so a repository with the same name
  # under a new account does not match.
  github_subject = "repo:Kost90@120409288/unorma@1506909356:ref:refs/heads/main"

  # Backend blocks accept literals only, so these repeat backend.tf.
  state_bucket_arn = "arn:aws:s3:::unorma-tfstate-117070723012"
  state_key        = "app/prod/terraform.tfstate"
}

resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

data "aws_iam_policy_document" "github_deploy_trust" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.github.arn]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = [local.github_subject]
    }
  }
}

resource "aws_iam_role" "github_deploy" {
  name                 = "${local.name}-github-deploy"
  description          = "Deploys the API code and the site from GitHub Actions"
  assume_role_policy   = data.aws_iam_policy_document.github_deploy_trust.json
  max_session_duration = 3600
}

data "aws_iam_policy_document" "github_deploy" {
  statement {
    sid       = "ListState"
    actions   = ["s3:ListBucket"]
    resources = [local.state_bucket_arn]

    # `terraform init` also looks for workspaces under env:/.
    condition {
      test     = "StringLike"
      variable = "s3:prefix"
      values   = ["${local.state_key}*", "env:/*"]
    }
  }

  statement {
    sid       = "ReadWriteState"
    actions   = ["s3:GetObject", "s3:PutObject"]
    resources = ["${local.state_bucket_arn}/${local.state_key}"]
  }

  statement {
    sid       = "LockState"
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["${local.state_bucket_arn}/${local.state_key}.tflock"]
  }

  # No iam:PassRole, so the function cannot be given another role.
  # Without ListTags GetFunction returns no tags, the state loses them, and the next plan wants to add them again.
  statement {
    sid = "UpdateApi"
    actions = [
      "lambda:GetFunction",
      "lambda:GetFunctionCodeSigningConfig",
      "lambda:GetFunctionConfiguration",
      "lambda:ListTags",
      "lambda:ListVersionsByFunction",
      "lambda:UpdateFunctionCode",
      "lambda:UpdateFunctionConfiguration",
    ]
    resources = [module.api.function_arn]
  }

  statement {
    sid       = "ListSite"
    actions   = ["s3:ListBucket"]
    resources = ["arn:aws:s3:::${module.site.bucket_name}"]
  }

  statement {
    sid       = "UploadSite"
    actions   = ["s3:PutObject", "s3:DeleteObject"]
    resources = ["arn:aws:s3:::${module.site.bucket_name}/*"]
  }

  statement {
    sid       = "InvalidateSite"
    actions   = ["cloudfront:CreateInvalidation"]
    resources = [module.site.distribution_arn]
  }

  # `terraform plan` looks up the managed policies of the site by name.
  statement {
    sid = "ReadManagedPolicies"
    actions = [
      "cloudfront:GetCachePolicy",
      "cloudfront:GetResponseHeadersPolicy",
      "cloudfront:ListCachePolicies",
      "cloudfront:ListResponseHeadersPolicies",
    ]
    resources = ["*"]
  }
}

resource "aws_iam_role_policy" "github_deploy" {
  name   = "deploy"
  role   = aws_iam_role.github_deploy.id
  policy = data.aws_iam_policy_document.github_deploy.json
}
