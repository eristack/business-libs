CREATE TABLE `rbac_permissions` (
	`name` varchar(255) NOT NULL,
	`description` varchar(512),
	CONSTRAINT `rbac_permissions_name` PRIMARY KEY(`name`)
);

CREATE TABLE `rbac_role_permissions` (
	`role` varchar(255) NOT NULL,
	`permission` varchar(255) NOT NULL,
	CONSTRAINT `rbac_role_permissions_role_permission_pk` PRIMARY KEY(`role`,`permission`)
);

CREATE TABLE `rbac_roles` (
	`name` varchar(255) NOT NULL,
	`description` varchar(512),
	CONSTRAINT `rbac_roles_name` PRIMARY KEY(`name`)
);

CREATE TABLE `rbac_subject_permissions` (
	`subject` varchar(255) NOT NULL,
	`permission` varchar(255) NOT NULL,
	CONSTRAINT `rbac_subject_permissions_subject_permission_pk` PRIMARY KEY(`subject`,`permission`)
);

CREATE TABLE `rbac_subject_roles` (
	`subject` varchar(255) NOT NULL,
	`role` varchar(255) NOT NULL,
	CONSTRAINT `rbac_subject_roles_subject_role_pk` PRIMARY KEY(`subject`,`role`)
);
