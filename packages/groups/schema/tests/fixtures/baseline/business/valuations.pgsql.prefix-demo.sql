CREATE TABLE "app_demo_cost_layers" (
	"key_id" text NOT NULL,
	"id" uuid NOT NULL,
	"qty" text NOT NULL,
	"unit_cost_amount" numeric,
	"currency" varchar(16) NOT NULL,
	"received_at" text NOT NULL,
	"expires_at" text,
	"sort" integer NOT NULL
);
