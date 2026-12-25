# A table with a generic composite key: PK groups items, SK orders them inside the group.
# Point-in-time recovery is paid and stays off (the default).
resource "aws_dynamodb_table" "this" {
  name           = var.name
  billing_mode   = "PROVISIONED"
  read_capacity  = var.read_capacity
  write_capacity = var.write_capacity
  hash_key       = "PK"
  range_key      = "SK"

  # Blocks deletion of the table, also by Terraform. To remove it on purpose, first apply with false.
  deletion_protection_enabled = var.deletion_protection

  # Only key attributes are declared; items may have any other attributes.
  attribute {
    name = "PK"
    type = "S"
  }

  attribute {
    name = "SK"
    type = "S"
  }
}
