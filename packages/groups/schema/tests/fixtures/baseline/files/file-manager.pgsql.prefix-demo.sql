CREATE TABLE "app_demo_files" (
	"id" uuid PRIMARY KEY NOT NULL,
	"status" text NOT NULL,
	"namespace" text NOT NULL,
	"owner_id" text,
	"client_upload_id" text,
	"ref_json" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"ready_at" timestamp with time zone
);

CREATE UNIQUE INDEX "app_demo_files_client_upload_uq" ON "app_demo_files" USING btree ("namespace","client_upload_id");
