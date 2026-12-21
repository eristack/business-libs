CREATE TABLE `app_demo_pending_logins` (
	`state` varchar(64) NOT NULL,
	`provider` varchar(64) NOT NULL,
	`code_verifier` text NOT NULL,
	`redirect_uri` text NOT NULL,
	`scopes` text,
	`metadata_json` text,
	`created_at` datetime NOT NULL,
	`expires_at` datetime NOT NULL,
	CONSTRAINT `app_demo_pending_logins_state` PRIMARY KEY(`state`)
);

CREATE TABLE `app_demo_provider_access_tokens` (
	`token` varchar(128) NOT NULL,
	`client_id` varchar(128) NOT NULL,
	`subject` varchar(255) NOT NULL,
	`scopes_json` text NOT NULL,
	`created_at` datetime NOT NULL,
	`expires_at` datetime NOT NULL,
	CONSTRAINT `app_demo_provider_access_tokens_token` PRIMARY KEY(`token`)
);

CREATE TABLE `app_demo_provider_authorization_codes` (
	`code` varchar(128) NOT NULL,
	`client_id` varchar(128) NOT NULL,
	`redirect_uri` text NOT NULL,
	`subject` varchar(255) NOT NULL,
	`scopes_json` text NOT NULL,
	`code_challenge` text NOT NULL,
	`created_at` datetime NOT NULL,
	`expires_at` datetime NOT NULL,
	CONSTRAINT `app_demo_provider_authorization_codes_code` PRIMARY KEY(`code`)
);

CREATE TABLE `app_demo_provider_clients` (
	`client_id` varchar(128) NOT NULL,
	`client_secret_hash` text,
	`redirect_uris_json` text NOT NULL,
	`allowed_scopes_json` text NOT NULL,
	`created_at` datetime NOT NULL,
	CONSTRAINT `app_demo_provider_clients_client_id` PRIMARY KEY(`client_id`)
);
