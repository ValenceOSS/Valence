ALTER TABLE "live_channel" ADD COLUMN "adult" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "live_channel" ADD COLUMN "archiveDays" integer;--> statement-breakpoint
ALTER TABLE "live_source" ADD COLUMN "xtream" jsonb;