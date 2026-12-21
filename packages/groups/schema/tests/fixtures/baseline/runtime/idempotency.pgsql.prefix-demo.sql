CREATE TABLE "app_demo_records" (
	"storage_key" text PRIMARY KEY NOT NULL,
	"state" text NOT NULL,
	"request_hash" text NOT NULL,
	"response_json" text,
	"error_message" text,
	"lease_expires_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);

CREATE UNIQUE INDEX "app_demo_records_key_uq" ON "app_demo_records" USING btree ("storage_key");
