import classifier from "@unorma/shared/data/classifier.json";

export const dynamic = "force-static";

/** `next build` writes the response to `out/kved-codes.json`: the browser needs only a tenth of the classifier. */
export function GET() {
  return Response.json(classifier.kvedCodes);
}
