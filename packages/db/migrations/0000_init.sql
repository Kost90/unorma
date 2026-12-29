-- Added by hand: drizzle-kit does not create extensions.
CREATE EXTENSION IF NOT EXISTS vector;
--> statement-breakpoint
CREATE TABLE "kved_codes" (
	"code" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	CONSTRAINT "kved_codes_code_format" CHECK ("kved_codes"."code" ~ '^[0-9]{2}[.][0-9]{2}$')
);
--> statement-breakpoint
CREATE TABLE "kved_nace_links" (
	"kved_code" text NOT NULL,
	"nace_code" text NOT NULL,
	"mapping_kind" text NOT NULL,
	"moved_activities" text,
	CONSTRAINT "kved_nace_links_pk" PRIMARY KEY("kved_code","nace_code"),
	CONSTRAINT "kved_nace_links_mapping_kind_valid" CHECK ("kved_nace_links"."mapping_kind" in ('one-to-one', 'many-to-one', 'one-to-many', 'many-to-many')),
	CONSTRAINT "kved_nace_links_nace_code_is_class" CHECK ("kved_nace_links"."nace_code" ~ '^[0-9]{2}[.][0-9]{2}$')
);
--> statement-breakpoint
CREATE TABLE "nace_codes" (
	"code" text PRIMARY KEY NOT NULL,
	"level" text NOT NULL,
	"parent_code" text,
	"title" text NOT NULL,
	"embedding" vector(768),
	CONSTRAINT "nace_codes_level_valid" CHECK ("nace_codes"."level" in ('section', 'division', 'group', 'class')),
	CONSTRAINT "nace_codes_code_format" CHECK (case "nace_codes"."level"
        when 'section' then "nace_codes"."code" ~ '^[A-Z]$'
        when 'division' then "nace_codes"."code" ~ '^[0-9]{2}$'
        when 'group' then "nace_codes"."code" ~ '^[0-9]{2}[.][0-9]$'
        when 'class' then "nace_codes"."code" ~ '^[0-9]{2}[.][0-9]{2}$'
      end),
	CONSTRAINT "nace_codes_parent_by_level" CHECK (("nace_codes"."level" = 'section') = ("nace_codes"."parent_code" is null))
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"phone" text,
	"email" text,
	"message" text,
	"consented_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "leads_has_contact" CHECK ("leads"."phone" is not null or "leads"."email" is not null)
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"channel" text NOT NULL,
	"email" text,
	"telegram_chat_id" bigint,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subscriptions_telegram_chat_id_key" UNIQUE("telegram_chat_id"),
	CONSTRAINT "subscriptions_channel_valid" CHECK ("subscriptions"."channel" in ('email', 'telegram')),
	CONSTRAINT "subscriptions_status_valid" CHECK ("subscriptions"."status" in ('pending', 'active', 'unsubscribed')),
	CONSTRAINT "subscriptions_address_by_channel" CHECK (case "subscriptions"."channel"
        when 'email' then "subscriptions"."email" is not null and "subscriptions"."telegram_chat_id" is null
        when 'telegram' then "subscriptions"."email" is null
          and ("subscriptions"."status" <> 'active' or "subscriptions"."telegram_chat_id" is not null)
      end)
);
--> statement-breakpoint
CREATE TABLE "legal_rule_nace_codes" (
	"legal_rule_id" bigint NOT NULL,
	"nace_code" text NOT NULL,
	"effect" text NOT NULL,
	"condition" text,
	CONSTRAINT "legal_rule_nace_codes_pk" PRIMARY KEY("legal_rule_id","nace_code"),
	CONSTRAINT "legal_rule_nace_codes_effect_valid" CHECK ("legal_rule_nace_codes"."effect" in ('blocked', 'warning', 'allowed')),
	CONSTRAINT "legal_rule_nace_codes_warning_has_condition" CHECK ("legal_rule_nace_codes"."effect" <> 'warning' or "legal_rule_nace_codes"."condition" is not null)
);
--> statement-breakpoint
CREATE TABLE "legal_rules" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "legal_rules_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"rule_id" text NOT NULL,
	"version" integer NOT NULL,
	"topic" text NOT NULL,
	"entity_types" text[] NOT NULL,
	"params" jsonb NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"legal_title" text NOT NULL,
	"legal_url" text NOT NULL,
	"valid_from" date NOT NULL,
	"valid_to" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "legal_rules_rule_id_version_key" UNIQUE("rule_id","version"),
	CONSTRAINT "legal_rules_version_positive" CHECK ("legal_rules"."version" >= 1),
	CONSTRAINT "legal_rules_topic_valid" CHECK ("legal_rules"."topic" in ('single_tax')),
	CONSTRAINT "legal_rules_entity_types_valid" CHECK (cardinality("legal_rules"."entity_types") > 0 and "legal_rules"."entity_types" <@ array['fop', 'tov']::text[]),
	CONSTRAINT "legal_rules_params_is_object" CHECK (jsonb_typeof("legal_rules"."params") = 'object'),
	CONSTRAINT "legal_rules_period_valid" CHECK ("legal_rules"."valid_to" >= "legal_rules"."valid_from")
);
--> statement-breakpoint
ALTER TABLE "kved_nace_links" ADD CONSTRAINT "kved_nace_links_kved_code_kved_codes_code_fk" FOREIGN KEY ("kved_code") REFERENCES "public"."kved_codes"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kved_nace_links" ADD CONSTRAINT "kved_nace_links_nace_code_nace_codes_code_fk" FOREIGN KEY ("nace_code") REFERENCES "public"."nace_codes"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nace_codes" ADD CONSTRAINT "nace_codes_parent_code_nace_codes_code_fk" FOREIGN KEY ("parent_code") REFERENCES "public"."nace_codes"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "legal_rule_nace_codes" ADD CONSTRAINT "legal_rule_nace_codes_legal_rule_id_legal_rules_id_fk" FOREIGN KEY ("legal_rule_id") REFERENCES "public"."legal_rules"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "legal_rule_nace_codes" ADD CONSTRAINT "legal_rule_nace_codes_nace_code_nace_codes_code_fk" FOREIGN KEY ("nace_code") REFERENCES "public"."nace_codes"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "kved_nace_links_nace_code_idx" ON "kved_nace_links" USING btree ("nace_code");--> statement-breakpoint
CREATE INDEX "nace_codes_parent_code_idx" ON "nace_codes" USING btree ("parent_code");--> statement-breakpoint
CREATE UNIQUE INDEX "subscriptions_email_key" ON "subscriptions" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "legal_rule_nace_codes_nace_code_idx" ON "legal_rule_nace_codes" USING btree ("nace_code");--> statement-breakpoint
CREATE UNIQUE INDEX "legal_rules_one_open_version_key" ON "legal_rules" USING btree ("rule_id") WHERE "legal_rules"."valid_to" is null;