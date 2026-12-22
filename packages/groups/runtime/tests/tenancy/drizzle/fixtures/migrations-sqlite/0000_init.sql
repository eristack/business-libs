CREATE TABLE items (
  id text PRIMARY KEY,
  label text NOT NULL
);
--> statement-breakpoint
CREATE TABLE epoch_counters (
  scope TEXT PRIMARY KEY,
  value INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT
);
--> statement-breakpoint
CREATE TABLE idempotency_records (
  storage_key TEXT PRIMARY KEY,
  state TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  response_json TEXT,
  error_message TEXT,
  lease_expires_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX idempotency_records_key_uq ON idempotency_records (storage_key);
--> statement-breakpoint
CREATE TABLE outbox_messages (
  id TEXT PRIMARY KEY,
  aggregate_type TEXT NOT NULL,
  aggregate_id TEXT NOT NULL,
  message_type TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE backseat_documents (
  collection TEXT NOT NULL,
  doc_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY (collection, doc_id)
);
