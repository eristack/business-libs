CREATE TABLE `app_demo_permissions` (
	`name` text PRIMARY KEY NOT NULL,
	`description` text
);

CREATE TABLE `app_demo_role_permissions` (
	`role` text NOT NULL,
	`permission` text NOT NULL,
	PRIMARY KEY(`role`, `permission`)
);

CREATE TABLE `app_demo_roles` (
	`name` text PRIMARY KEY NOT NULL,
	`description` text
);

CREATE TABLE `app_demo_subject_permissions` (
	`subject` text NOT NULL,
	`permission` text NOT NULL,
	PRIMARY KEY(`subject`, `permission`)
);

CREATE TABLE `app_demo_subject_roles` (
	`subject` text NOT NULL,
	`role` text NOT NULL,
	PRIMARY KEY(`subject`, `role`)
);
