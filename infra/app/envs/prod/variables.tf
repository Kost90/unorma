variable "app_version" {
  description = "Release version reported by GET /health (APP_VERSION): the short commit hash. No default, so a deploy cannot forget it."
  type        = string
}

variable "api_reserved_concurrency" {
  description = <<-EOT
    Reserved concurrency of the API. null until the account quota "Concurrent executions" is raised:
    it is 10 now, and that quota is itself the limit on parallel requests.
  EOT
  type        = number
  default     = null
}

variable "edr_read_capacity" {
  description = "RCU of the ЄДР table; 25 is free."
  type        = number
  default     = 25
}

variable "edr_write_capacity" {
  description = "WCU of the ЄДР table; 25 is free. Can be raised for the first import and then lowered again."
  type        = number
  default     = 25
}

variable "edr_deletion_protection" {
  description = "Blocks deletion of the ЄДР table. Set to false only to destroy the stack on purpose."
  type        = bool
  default     = true
}
