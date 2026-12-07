ALTER TABLE "library" ADD COLUMN "looksUpArtwork" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "library" ADD COLUMN "splitsArtistsOn" text DEFAULT 'listed' NOT NULL;--> statement-breakpoint
ALTER TABLE "library" ADD COLUMN "measuresLoudness" boolean DEFAULT true NOT NULL;