CREATE TABLE `rbac_permissions` (
	`name` text PRIMARY KEY NOT NULL,
	`description` text
);

CREATE TABLE `rbac_role_permissions` (
	`role` text NOT NULL,
	`permission` text NOT NULL,
	PRIMARY KEY(`role`, `permission`)
);

CREATE TABLE `rbac_roles` (
	`name` text PRIMARY KEY NOT NULL,
	`description` text
);

CREATE TABLE `rbac_subject_permissions` (
	`subject` text NOT NULL,
	`permission` text NOT NULL,
	PRIMARY KEY(`subject`, `permission`)
);

CREATE TABLE `rbac_subject_roles` (
	`subject` text NOT NULL,
	`role` text NOT NULL,
	PRIMARY KEY(`subject`, `role`)
);
