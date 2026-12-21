CREATE TABLE `app_demo_files` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`namespace` text NOT NULL,
	`owner_id` text,
	`client_upload_id` text,
	`ref_json` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`ready_at` text
);

CREATE UNIQUE INDEX `app_demo_files_client_upload_uq` ON `app_demo_files` (`namespace`,`client_upload_id`);
