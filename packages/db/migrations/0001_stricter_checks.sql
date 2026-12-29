ALTER TABLE "nace_codes" DROP CONSTRAINT "nace_codes_parent_by_level";--> statement-breakpoint
DROP INDEX "legal_rules_one_open_version_key";--> statement-breakpoint
ALTER TABLE "nace_codes" ADD CONSTRAINT "nace_codes_parent_by_level" CHECK (coalesce(case "nace_codes"."level"
        when 'section' then "nace_codes"."parent_code" is null
        when 'division' then "nace_codes"."parent_code" ~ '^[A-Z]$'
        when 'group' then "nace_codes"."parent_code" = left("nace_codes"."code", 2)
        when 'class' then "nace_codes"."parent_code" = left("nace_codes"."code", 4)
      end, false));--> statement-breakpoint
ALTER TABLE "legal_rule_nace_codes" ADD CONSTRAINT "legal_rule_nace_codes_condition_not_blank" CHECK ("legal_rule_nace_codes"."condition" ~ '[^[:space:]]');--> statement-breakpoint
ALTER TABLE "legal_rules" ADD CONSTRAINT "legal_rules_legal_url_format" CHECK ("legal_rules"."legal_url" ~ '^https?://[^[:space:]]+$');--> statement-breakpoint
-- Added by hand from here on: drizzle-kit knows neither extensions nor exclusion constraints.
-- It replaces "legal_rules_one_open_version_key": two open versions always overlap.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "legal_rules" ADD CONSTRAINT "legal_rules_versions_do_not_overlap" EXCLUDE USING gist ("rule_id" WITH =, daterange("valid_from", "valid_to", '[]') WITH &&);
