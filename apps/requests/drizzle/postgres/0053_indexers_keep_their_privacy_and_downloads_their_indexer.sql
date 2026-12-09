ALTER TABLE "valence_requests"."indexer" ADD COLUMN "privacy" text;--> statement-breakpoint
ALTER TABLE "valence_requests"."download" ADD COLUMN "indexer_id" uuid;