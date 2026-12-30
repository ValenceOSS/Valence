CREATE TABLE `media_on_screen` (
	`mediaItemId` varchar(64) NOT NULL,
	`faces` json,
	`facesOf` varchar(255),
	`facesAgainAfter` datetime(3),
	`songs` json,
	`songsOf` varchar(255),
	`songsAgainAfter` datetime(3),
	CONSTRAINT `media_on_screen_mediaItemId` PRIMARY KEY(`mediaItemId`)
);
--> statement-breakpoint
ALTER TABLE `viewer_profile` ADD `showsOnScreen` boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `media_on_screen` ADD CONSTRAINT `media_on_screen_mediaItemId_media_item_id_fk` FOREIGN KEY (`mediaItemId`) REFERENCES `media_item`(`id`) ON DELETE cascade ON UPDATE no action;