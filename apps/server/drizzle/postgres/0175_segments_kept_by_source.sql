DROP INDEX "media_segment_kind_idx";--> statement-breakpoint
CREATE UNIQUE INDEX "media_segment_kind_source_idx" ON "media_segment" USING btree ("mediaItemId","kind","source");