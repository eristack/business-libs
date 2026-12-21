CREATE TABLE "app_demo_delivery_events" (
	"id" uuid PRIMARY KEY NOT NULL,
	"vendor" text NOT NULL,
	"event_type" text NOT NULL,
	"provider_event_id" text,
	"message_id" text,
	"payload_json" text NOT NULL,
	"received_at" timestamp with time zone NOT NULL
);

CREATE TABLE "app_demo_messages" (
	"id" uuid PRIMARY KEY NOT NULL,
	"channel" text NOT NULL,
	"vendor" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"status" text NOT NULL,
	"to" text NOT NULL,
	"subject" text,
	"provider_message_id" text,
	"metadata_json" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);

CREATE UNIQUE INDEX "app_demo_delivery_evt_uq" ON "app_demo_delivery_events" USING btree ("vendor","provider_event_id");

CREATE UNIQUE INDEX "app_demo_msg_idem_uq" ON "app_demo_messages" USING btree ("vendor","idempotency_key");
