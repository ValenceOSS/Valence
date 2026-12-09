CREATE TABLE `song_link` (
	`key` varchar(255) NOT NULL,
	`mediaItemId` varchar(64) NOT NULL,
	`linkedAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `song_link_key` PRIMARY KEY(`key`)
);
--> statement-breakpoint
ALTER TABLE `song_link` ADD CONSTRAINT `song_link_mediaItemId_media_item_id_fk` FOREIGN KEY (`mediaItemId`) REFERENCES `media_item`(`id`) ON DELETE cascade ON UPDATE no action;