# Input: `terraform show -json <plan>`. Prints every change that the automatic deploy must not make, one per line.
# Allowed: new code and a new APP_VERSION of the API function. Prints addresses only: values can be secret.

def api: "module.api.aws_lambda_function.this";

def without_release:
  del(.source_code_hash, .code_sha256, .last_modified)
  | del(.environment[]?.variables.APP_VERSION);

def is_moved_or_imported: .previous_address != null or .change.importing != null;

def is_release:
  .address == api
  and (is_moved_or_imported | not)
  and .change.actions == ["update"]
  and (.change.before | without_release) == (.change.after | without_release);

if has("resource_changes") or has("planned_values") then . else error("not a Terraform plan") end
| (
    .resource_changes[]?
    | select(.change.actions != ["no-op"] or is_moved_or_imported)
    | select(is_release | not)
    | "\(.change.actions | join("+")) \(.address)"
  ),
  (.deferred_changes[]? | "deferred \(.resource_change.address)"),
  (.action_invocations[]? | "action \(.address)"),
  (.deferred_action_invocations[]? | "deferred action \(.action_invocation.address)")
