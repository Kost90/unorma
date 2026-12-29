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
