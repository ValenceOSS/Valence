ALTER TABLE `media_segment` MODIFY COLUMN `source` varchar(32) NOT NULL;--> statement-breakpoint
ALTER TABLE `media_segment` ADD CONSTRAINT `media_segment_kind_source_idx` UNIQUE(`mediaItemId`,`kind`,`source`);--> statement-breakpoint
ALTER TABLE `media_segment` DROP INDEX `media_segment_kind_idx`;