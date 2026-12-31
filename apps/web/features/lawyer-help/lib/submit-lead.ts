import type { LeadRequest, LeadResponse } from "@unorma/shared/schemas";

/** An `HttpError` with a message from the API is shown to the user as it is. */
export async function submitLead(_lead: LeadRequest): Promise<LeadResponse> {
  // TODO(owner): take a Turnstile token as an argument and send the lead to `API_ROUTES.leads`
  throw new Error("Not implemented");
}
