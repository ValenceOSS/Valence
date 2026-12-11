CREATE TABLE "valence_requests"."music_sources" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"songs" jsonb,
	"albums" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "valence_requests"."media_request" ADD COLUMN "song" jsonb;