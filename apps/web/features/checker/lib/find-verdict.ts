import type { KvedMapping, NaceCandidate, SingleTaxProfile } from "@unorma/shared";

export const findVerdict = ({ singleTax }: NaceCandidate, profile: SingleTaxProfile) =>
  singleTax.find((v) => v.entityType === profile.entityType && v.taxGroup === profile.taxGroup);

export function getMappingStatus({ kvedCode, candidates }: KvedMapping) {
  const [first, ...others] = candidates;
  if (first === undefined) return "not-found";
  if (others.length > 0) return "choice";
  return first.naceCode === kvedCode ? "unchanged" : "renamed";
}
