CREATE TABLE "rbac_permissions" (
	"name" text PRIMARY KEY NOT NULL,
	"description" text
);

CREATE TABLE "rbac_role_permissions" (
	"role" text NOT NULL,
	"permission" text NOT NULL,
	CONSTRAINT "rbac_role_permissions_role_permission_pk" PRIMARY KEY("role","permission")
);

CREATE TABLE "rbac_roles" (
	"name" text PRIMARY KEY NOT NULL,
	"description" text
);

CREATE TABLE "rbac_subject_permissions" (
	"subject" text NOT NULL,
	"permission" text NOT NULL,
	CONSTRAINT "rbac_subject_permissions_subject_permission_pk" PRIMARY KEY("subject","permission")
);

CREATE TABLE "rbac_subject_roles" (
	"subject" text NOT NULL,
	"role" text NOT NULL,
	CONSTRAINT "rbac_subject_roles_subject_role_pk" PRIMARY KEY("subject","role")
);
