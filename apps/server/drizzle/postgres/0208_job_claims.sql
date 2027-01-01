ALTER TABLE "queued_job" ADD COLUMN "claimedBy" text;--> statement-breakpoint
ALTER TABLE "queued_job" ADD COLUMN "heardFromAt" timestamp;