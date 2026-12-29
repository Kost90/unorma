variable "name" {
  description = "Function name; also used for the IAM role and the log group."
  type        = string
}

variable "source_dir" {
  description = "Folder with the built code. It must exist before `terraform plan`. *.map files are not deployed."
  type        = string
}

variable "handler" {
  description = "Entry point, <file>.<export>."
  type        = string
}

variable "runtime" {
  description = "Node.js runtime."
  type        = string
  default     = "nodejs24.x"
}

variable "memory_size" {
  description = "Memory in MB. CPU grows with it."
  type        = number
  default     = 512
}

variable "timeout" {
  description = "Timeout in seconds."
  type        = number
  default     = 10
}

variable "environment" {
  description = "Environment variables. Not for secrets: the values are stored in the Terraform state."
  type        = map(string)
  default     = {}
}

variable "reserved_concurrency" {
  description = <<-EOT
    Maximum number of parallel executions, set aside for this function. null means no reservation.
    AWS rejects a value that leaves too little unreserved concurrency in the account, so an account with
    the starting quota of 10 cannot reserve anything.
  EOT
  type        = number
  default     = null
}

variable "log_retention_days" {
  description = "How long CloudWatch keeps the logs."
  type        = number
  default     = 14
}

variable "policy_statements" {
  description = "What the function may do besides writing its own logs."
  type = list(object({
    sid       = string
    actions   = list(string)
    resources = list(string)
  }))
  default = []
}

variable "url_auth_type" {
  description = "Function URL authorization: NONE (public) or AWS_IAM (signed requests only)."
  type        = string

  validation {
    condition     = contains(["NONE", "AWS_IAM"], var.url_auth_type)
    error_message = "url_auth_type must be NONE or AWS_IAM."
  }
}

variable "cors" {
  description = "CORS of the Function URL. Browsers enforce it; it does not protect the API from other clients."
  type = object({
    allow_origins = list(string)
    allow_methods = list(string)
    allow_headers = optional(list(string), [])
    max_age       = optional(number, 3600)
  })
}
