CREATE TABLE "job_legs" (
	"job_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"origin_port_id" uuid NOT NULL,
	"destination_port_id" uuid NOT NULL,
	CONSTRAINT "job_legs_job_id_seq_pk" PRIMARY KEY("job_id","seq")
);

CREATE TABLE "job_line_notes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"job_id" uuid NOT NULL,
	"line_no" integer NOT NULL,
	"body" text NOT NULL
);

CREATE TABLE "job_lines" (
	"job_id" uuid NOT NULL,
	"line_no" integer NOT NULL,
	"description" text NOT NULL,
	CONSTRAINT "job_lines_job_id_line_no_pk" PRIMARY KEY("job_id","line_no")
);

CREATE TABLE "jobs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"number" text NOT NULL,
	"partner_id" uuid NOT NULL,
	"parent_job_id" uuid,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "jobs_number_unique" UNIQUE("number")
);

CREATE TABLE "partners" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);

CREATE TABLE "ports" (
	"id" uuid PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL
);

CREATE TABLE "users" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);

CREATE INDEX "jobs_created_desc_idx" ON "jobs" USING btree ("created_at" DESC NULLS LAST);

CREATE INDEX "jobs_open_idx" ON "jobs" USING btree ("partner_id") WHERE "jobs"."archived_at" is null;

CREATE INDEX "ports_name_lower_idx" ON "ports" USING btree (lower("name"));

CREATE UNIQUE INDEX "ports_code_lower_idx" ON "ports" USING btree (lower("code"));

ALTER TABLE "job_legs" ADD CONSTRAINT "job_legs_destination_port_id_ports_id_fk" FOREIGN KEY ("destination_port_id") REFERENCES "public"."ports"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "job_legs" ADD CONSTRAINT "job_legs_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;

ALTER TABLE "job_legs" ADD CONSTRAINT "job_legs_origin_port_id_ports_id_fk" FOREIGN KEY ("origin_port_id") REFERENCES "public"."ports"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "job_line_notes" ADD CONSTRAINT "job_line_notes_line_fk" FOREIGN KEY ("job_id","line_no") REFERENCES "public"."job_lines"("job_id","line_no") ON DELETE cascade ON UPDATE restrict;

ALTER TABLE "job_lines" ADD CONSTRAINT "job_lines_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;

ALTER TABLE "jobs" ADD CONSTRAINT "jobs_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "jobs" ADD CONSTRAINT "jobs_parent_job_id_jobs_id_fk" FOREIGN KEY ("parent_job_id") REFERENCES "public"."jobs"("id") ON DELETE set null ON UPDATE no action;

ALTER TABLE "jobs" ADD CONSTRAINT "jobs_partner_id_partners_id_fk" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id") ON DELETE cascade ON UPDATE no action;
