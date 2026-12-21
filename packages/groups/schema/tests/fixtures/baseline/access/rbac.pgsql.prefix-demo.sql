CREATE TABLE "app_demo_permissions" (
	"name" text PRIMARY KEY NOT NULL,
	"description" text
);

CREATE TABLE "app_demo_role_permissions" (
	"role" text NOT NULL,
	"permission" text NOT NULL,
	CONSTRAINT "app_demo_role_permissions_role_permission_pk" PRIMARY KEY("role","permission")
);

CREATE TABLE "app_demo_roles" (
	"name" text PRIMARY KEY NOT NULL,
	"description" text
);

CREATE TABLE "app_demo_subject_permissions" (
	"subject" text NOT NULL,
	"permission" text NOT NULL,
	CONSTRAINT "app_demo_subject_permissions_subject_permission_pk" PRIMARY KEY("subject","permission")
);

CREATE TABLE "app_demo_subject_roles" (
	"subject" text NOT NULL,
	"role" text NOT NULL,
	CONSTRAINT "app_demo_subject_roles_subject_role_pk" PRIMARY KEY("subject","role")
);
