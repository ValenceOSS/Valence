ALTER TABLE "book" ADD COLUMN "subtitle" text;--> statement-breakpoint
ALTER TABLE "book" ADD COLUMN "publisher" text;--> statement-breakpoint
ALTER TABLE "book" ADD COLUMN "language" text;--> statement-breakpoint
ALTER TABLE "book" ADD COLUMN "keptFields" jsonb;--> statement-breakpoint
ALTER TABLE "book" ADD COLUMN "matchedChapters" jsonb;--> statement-breakpoint
ALTER TABLE "book" ADD COLUMN "matchState" text;--> statement-breakpoint
ALTER TABLE "book" ADD COLUMN "isAbridged" boolean;