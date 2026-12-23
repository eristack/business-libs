CREATE TABLE items (
  id text PRIMARY KEY,
  label text NOT NULL
);
--> statement-breakpoint
CREATE TABLE epoch_counters (
  scope text PRIMARY KEY,
  value integer NOT NULL DEFAULT 0,
  updated_at timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE idempotency_records (
  storage_key text PRIMARY KEY,
  state text NOT NULL,
  request_hash text NOT NULL,
  response_json text,
  error_message text,
  lease_expires_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL,
  updated_at timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX idempotency_records_key_uq ON idempotency_records (storage_key);
--> statement-breakpoint
CREATE TABLE outbox_messages (
  id text PRIMARY KEY,
  aggregate_type text NOT NULL,
  aggregate_id text NOT NULL,
  message_type text NOT NULL,
  payload_json text NOT NULL,
  idempotency_key text NOT NULL,
  status text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  created_at timestamp with time zone NOT NULL,
  updated_at timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX outbox_idem_uq ON outbox_messages (idempotency_key);
--> statement-breakpoint
CREATE TABLE backseat_documents (
  collection text NOT NULL,
  doc_id text NOT NULL,
  payload text NOT NULL,
  PRIMARY KEY (collection, doc_id)
);
