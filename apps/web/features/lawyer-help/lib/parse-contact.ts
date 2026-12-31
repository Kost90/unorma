export type LeadContact = { phone: string } | { email: string };

/** `null`: neither a phone number nor an email. */
export function parseContact(_contact: string): LeadContact | null {
  // TODO(owner): find out whether the text is a phone number or an email
  throw new Error("Not implemented");
}
