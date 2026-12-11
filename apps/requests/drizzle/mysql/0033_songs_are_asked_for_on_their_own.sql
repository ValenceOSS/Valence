CREATE TABLE `requests_music_sources` (
	`id` int NOT NULL DEFAULT 1,
	`songs` json,
	`albums` json,
	`updated_at` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `requests_music_sources_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `requests_media_request` ADD `song` json;