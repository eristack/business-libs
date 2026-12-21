CREATE TABLE "idempotency_records" (
	"storage_key" text PRIMARY KEY NOT NULL,
	"state" text NOT NULL,
	"request_hash" text NOT NULL,
	"response_json" text,
	"error_message" text,
	"lease_expires_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);

CREATE UNIQUE INDEX "idempotency_records_key_uq" ON "idempotency_records" USING btree ("storage_key");
