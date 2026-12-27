ALTER TABLE "legal_rules" ADD COLUMN "superseded_at" timestamp with time zone;--> statement-breakpoint
-- Added by hand from here on: drizzle-kit does not know exclusion constraints.
-- The same constraint as in 0001, but a superseded version no longer takes up its dates.
ALTER TABLE "legal_rules" DROP CONSTRAINT "legal_rules_versions_do_not_overlap";
--> statement-breakpoint
ALTER TABLE "legal_rules" ADD CONSTRAINT "legal_rules_versions_do_not_overlap" EXCLUDE USING gist ("rule_id" WITH =, daterange("valid_from", "valid_to", '[]') WITH &&) WHERE ("superseded_at" IS NULL);
