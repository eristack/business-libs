CREATE TABLE "payment_manager_gateway_events" (
	"id" uuid PRIMARY KEY NOT NULL,
	"gateway" text NOT NULL,
	"event_type" text NOT NULL,
	"gateway_event_id" text,
	"payload_json" text NOT NULL,
	"intent_id" text,
	"received_at" timestamp with time zone NOT NULL
);

CREATE TABLE "payment_manager_payment_intents" (
	"id" uuid PRIMARY KEY NOT NULL,
	"status" text NOT NULL,
	"gateway" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"amount_json" text NOT NULL,
	"gateway_intent_id" text,
	"client_secret" text,
	"metadata_json" text,
	"owner_id" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);

CREATE UNIQUE INDEX "payment_manager_gateway_evt_uq" ON "payment_manager_gateway_events" USING btree ("gateway","gateway_event_id");

CREATE UNIQUE INDEX "payment_manager_intent_idem_uq" ON "payment_manager_payment_intents" USING btree ("gateway","idempotency_key");
