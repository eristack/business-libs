CREATE TABLE `app_demo_jwt_auth_credentials` (
	`id` char(36) NOT NULL,
	`subject` varchar(255) NOT NULL,
	`username` varchar(255) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	`disabled_at` datetime,
	CONSTRAINT `app_demo_jwt_auth_credentials_id` PRIMARY KEY(`id`),
	CONSTRAINT `app_demo_jwt_auth_credentials_subject_unique` UNIQUE(`subject`),
	CONSTRAINT `app_demo_jwt_auth_credentials_username_unique` UNIQUE(`username`)
);

CREATE TABLE `app_demo_jwt_auth_refresh_tokens` (
	`id` char(36) NOT NULL,
	`subject` varchar(255) NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`family_id` varchar(64) NOT NULL,
	`expires_at` datetime NOT NULL,
	`revoked_at` datetime,
	`created_at` datetime NOT NULL,
	`replaced_by_token_id` varchar(64),
	`claims` json,
	CONSTRAINT `app_demo_jwt_auth_refresh_tokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `app_demo_jwt_auth_refresh_tokens_token_hash_unique` UNIQUE(`token_hash`)
);
