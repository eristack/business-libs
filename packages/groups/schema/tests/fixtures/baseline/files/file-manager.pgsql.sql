CREATE TABLE "file_manager_files" (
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

CREATE UNIQUE INDEX "file_manager_files_client_upload_uq" ON "file_manager_files" USING btree ("namespace","client_upload_id");
