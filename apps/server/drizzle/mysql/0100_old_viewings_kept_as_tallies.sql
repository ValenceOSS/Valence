CREATE TABLE `watch_tally` (
	`profileId` varchar(64) NOT NULL,
	`mediaItemId` varchar(64) NOT NULL,
	`secondsWatched` float NOT NULL DEFAULT 0,
	`timesFinished` int NOT NULL DEFAULT 0,
	CONSTRAINT `watch_tally_profileId_mediaItemId_pk` PRIMARY KEY(`profileId`,`mediaItemId`)
);
--> statement-breakpoint
ALTER TABLE `watch_tally` ADD CONSTRAINT `watch_tally_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `watch_tally` ADD CONSTRAINT `watch_tally_mediaItemId_media_item_id_fk` FOREIGN KEY (`mediaItemId`) REFERENCES `media_item`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `watch_tally_item_idx` ON `watch_tally` (`mediaItemId`);