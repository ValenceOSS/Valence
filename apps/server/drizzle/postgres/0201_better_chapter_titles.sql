ALTER TABLE "book" ADD COLUMN "foundChapters" jsonb;--> statement-breakpoint
ALTER TABLE "book" ADD COLUMN "chapterEdits" jsonb;--> statement-breakpoint
ALTER TABLE "media_item" ADD COLUMN "foundChapters" jsonb;--> statement-breakpoint
ALTER TABLE "media_item" ADD COLUMN "chapterEdits" jsonb;