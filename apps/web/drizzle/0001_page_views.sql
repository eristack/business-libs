CREATE TABLE "page_views" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"day" date NOT NULL,
	"path" text NOT NULL,
	"locale" text,
	"referrer_host" text,
	"country" text,
	"device" text NOT NULL,
	"visitor_hash" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX "page_views_day_idx" ON "page_views" USING btree ("day");
--> statement-breakpoint
CREATE INDEX "page_views_path_day_idx" ON "page_views" USING btree ("path","day");