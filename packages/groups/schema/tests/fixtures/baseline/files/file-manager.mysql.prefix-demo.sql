CREATE TABLE `app_demo_files` (
	`id` char(36) NOT NULL,
	`status` varchar(32) NOT NULL,
	`namespace` varchar(128) NOT NULL,
	`owner_id` varchar(128),
	`client_upload_id` varchar(255),
	`ref_json` text NOT NULL,
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	`ready_at` datetime(3),
	CONSTRAINT `app_demo_files_id` PRIMARY KEY(`id`),
	CONSTRAINT `app_demo_files_client_upload_uq` UNIQUE(`namespace`,`client_upload_id`)
);
