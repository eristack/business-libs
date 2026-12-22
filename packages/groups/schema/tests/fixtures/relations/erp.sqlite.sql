CREATE TABLE `job_legs` (
	`job_id` text NOT NULL,
	`seq` integer NOT NULL,
	`origin_port_id` text NOT NULL,
	`destination_port_id` text NOT NULL,
	PRIMARY KEY(`job_id`, `seq`),
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`origin_port_id`) REFERENCES `ports`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`destination_port_id`) REFERENCES `ports`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE `job_line_notes` (
	`id` text PRIMARY KEY NOT NULL,
	`job_id` text NOT NULL,
	`line_no` integer NOT NULL,
	`body` text NOT NULL,
	FOREIGN KEY (`job_id`,`line_no`) REFERENCES `job_lines`(`job_id`,`line_no`) ON UPDATE restrict ON DELETE cascade
);

CREATE TABLE `job_lines` (
	`job_id` text NOT NULL,
	`line_no` integer NOT NULL,
	`description` text NOT NULL,
	PRIMARY KEY(`job_id`, `line_no`),
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE cascade
);

CREATE TABLE `jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`number` text NOT NULL,
	`partner_id` text NOT NULL,
	`parent_job_id` text,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL,
	`archived_at` text,
	FOREIGN KEY (`partner_id`) REFERENCES `partners`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`parent_job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE `partners` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL
);

CREATE TABLE `ports` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL
);

CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL
);

CREATE INDEX `jobs_created_desc_idx` ON `jobs` ("created_at" desc);

CREATE INDEX `jobs_open_idx` ON `jobs` (`partner_id`) WHERE "jobs"."archived_at" is null;

CREATE INDEX `ports_name_lower_idx` ON `ports` (lower("name"));

CREATE UNIQUE INDEX `jobs_number_unique` ON `jobs` (`number`);

CREATE UNIQUE INDEX `ports_code_lower_idx` ON `ports` (lower("code"));

CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);
