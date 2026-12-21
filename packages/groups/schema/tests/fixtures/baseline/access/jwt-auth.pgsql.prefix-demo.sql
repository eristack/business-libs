CREATE TABLE "app_demo_jwt_auth_credentials" (
	"id" uuid PRIMARY KEY NOT NULL,
	"subject" text NOT NULL,
	"username" text NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"disabled_at" timestamp with time zone,
	CONSTRAINT "app_demo_jwt_auth_credentials_subject_unique" UNIQUE("subject"),
	CONSTRAINT "app_demo_jwt_auth_credentials_username_unique" UNIQUE("username")
);

CREATE TABLE "app_demo_jwt_auth_refresh_tokens" (
	"id" uuid PRIMARY KEY NOT NULL,
	"subject" text NOT NULL,
	"token_hash" text NOT NULL,
	"family_id" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"replaced_by_token_id" text,
	"claims" jsonb,
	CONSTRAINT "app_demo_jwt_auth_refresh_tokens_token_hash_unique" UNIQUE("token_hash")
);
