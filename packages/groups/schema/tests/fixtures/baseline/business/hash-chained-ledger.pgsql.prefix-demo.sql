CREATE TABLE "app_demo_entries" (
	"id" uuid PRIMARY KEY NOT NULL,
	"chain_id" text NOT NULL,
	"sequence" integer NOT NULL,
	"opening_balance" text NOT NULL,
	"in_amount" text NOT NULL,
	"out_amount" text NOT NULL,
	"adjustment" text NOT NULL,
	"closing_balance" text NOT NULL,
	"entry_type" text NOT NULL,
	"entry_type_id" text NOT NULL,
	"occurred_at" text NOT NULL,
	"prev_hash" text,
	"entry_hash" text NOT NULL,
	"meta_json" text,
	"idempotency_key" text
);

CREATE TABLE "app_demo_snapshots" (
	"chain_id" text PRIMARY KEY NOT NULL,
	"sequence" integer NOT NULL,
	"balance" text NOT NULL,
	"entry_hash" text NOT NULL,
	"updated_at" text NOT NULL
);

CREATE UNIQUE INDEX "app_demo_entries_chain_seq_uq" ON "app_demo_entries" USING btree ("chain_id","sequence");

CREATE UNIQUE INDEX "app_demo_entries_idem_uq" ON "app_demo_entries" USING btree ("chain_id","idempotency_key");
