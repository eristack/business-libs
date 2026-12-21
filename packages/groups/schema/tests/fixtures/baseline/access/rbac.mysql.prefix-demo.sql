CREATE TABLE `app_demo_permissions` (
	`name` varchar(255) NOT NULL,
	`description` varchar(512),
	CONSTRAINT `app_demo_permissions_name` PRIMARY KEY(`name`)
);

CREATE TABLE `app_demo_role_permissions` (
	`role` varchar(255) NOT NULL,
	`permission` varchar(255) NOT NULL,
	CONSTRAINT `app_demo_role_permissions_role_permission_pk` PRIMARY KEY(`role`,`permission`)
);

CREATE TABLE `app_demo_roles` (
	`name` varchar(255) NOT NULL,
	`description` varchar(512),
	CONSTRAINT `app_demo_roles_name` PRIMARY KEY(`name`)
);

CREATE TABLE `app_demo_subject_permissions` (
	`subject` varchar(255) NOT NULL,
	`permission` varchar(255) NOT NULL,
	CONSTRAINT `app_demo_subject_permissions_subject_permission_pk` PRIMARY KEY(`subject`,`permission`)
);

CREATE TABLE `app_demo_subject_roles` (
	`subject` varchar(255) NOT NULL,
	`role` varchar(255) NOT NULL,
	CONSTRAINT `app_demo_subject_roles_subject_role_pk` PRIMARY KEY(`subject`,`role`)
);
