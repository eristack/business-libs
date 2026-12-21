CREATE TABLE `app_demo_jwt_auth_credentials` (
	`id` text PRIMARY KEY NOT NULL,
	`subject` text NOT NULL,
	`username` text NOT NULL,
	`password_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`disabled_at` integer
);

CREATE TABLE `app_demo_jwt_auth_refresh_tokens` (
	`id` text PRIMARY KEY NOT NULL,
	`subject` text NOT NULL,
	`token_hash` text NOT NULL,
	`family_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	`revoked_at` integer,
	`created_at` integer NOT NULL,
	`replaced_by_token_id` text,
	`claims` text
);

CREATE UNIQUE INDEX `app_demo_jwt_auth_credentials_subject_unique` ON `app_demo_jwt_auth_credentials` (`subject`);

CREATE UNIQUE INDEX `app_demo_jwt_auth_credentials_username_unique` ON `app_demo_jwt_auth_credentials` (`username`);

CREATE UNIQUE INDEX `app_demo_jwt_auth_refresh_tokens_token_hash_unique` ON `app_demo_jwt_auth_refresh_tokens` (`token_hash`);
