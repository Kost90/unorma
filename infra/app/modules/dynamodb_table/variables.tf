variable "name" {
  description = "Table name."
  type        = string
}

variable "read_capacity" {
  description = "Provisioned RCU. The always-free 25 RCU are shared by all tables of the account in the region."
  type        = number
  default     = 25
}

variable "write_capacity" {
  description = "Provisioned WCU. The always-free 25 WCU are shared by all tables of the account in the region."
  type        = number
  default     = 25
}

variable "deletion_protection" {
  description = "Blocks deletion of the table, also by Terraform."
  type        = bool
  default     = true
}
