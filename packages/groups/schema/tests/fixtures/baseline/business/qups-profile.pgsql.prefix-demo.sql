CREATE TABLE "app_demo_pricing_fields" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" text NOT NULL,
	"key" text NOT NULL,
	"label" text,
	"kind" text NOT NULL,
	"role" text NOT NULL,
	"enabled" boolean NOT NULL,
	"required" boolean,
	"position" integer NOT NULL
);

CREATE TABLE "app_demo_pricing_profile_modifier_kinds" (
	"profile_id" text NOT NULL,
	"kind" text NOT NULL,
	CONSTRAINT "app_demo_pricing_profile_modifier_kinds_profile_id_kind_pk" PRIMARY KEY("profile_id","kind")
);

CREATE TABLE "app_demo_pricing_profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"entity_key" text NOT NULL,
	"default_truth" text NOT NULL,
	"default_currency_code" text NOT NULL,
	"default_tax_rate_percent" text,
	"default_tax_mode" text,
	"active" boolean NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
