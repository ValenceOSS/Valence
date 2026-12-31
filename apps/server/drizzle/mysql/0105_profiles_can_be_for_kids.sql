CREATE TABLE `profile_title_exception` (
	`id` varchar(64) NOT NULL,
	`profileId` varchar(64) NOT NULL,
	`mediaItemId` varchar(64),
	`seriesId` varchar(64),
	`effect` mediumtext NOT NULL,
	`setAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `profile_title_exception_id` PRIMARY KEY(`id`),
	CONSTRAINT `profile_title_exception_item_idx` UNIQUE(`profileId`,`mediaItemId`),
	CONSTRAINT `profile_title_exception_series_idx` UNIQUE(`profileId`,`seriesId`),
	CONSTRAINT `profile_title_exception_effect` CHECK(`profile_title_exception`.`effect` in ('allow', 'deny'))
);
--> statement-breakpoint
ALTER TABLE `viewer_profile` ADD `isKids` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `viewer_profile` ADD `hidesExplicitMusic` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `viewer_profile` ADD `mayJoinParties` boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `viewer_profile` ADD `mayChangeSettings` boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `profile_title_exception` ADD CONSTRAINT `profile_title_exception_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `profile_title_exception` ADD CONSTRAINT `profile_title_exception_mediaItemId_media_item_id_fk` FOREIGN KEY (`mediaItemId`) REFERENCES `media_item`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `profile_title_exception` ADD CONSTRAINT `profile_title_exception_seriesId_series_id_fk` FOREIGN KEY (`seriesId`) REFERENCES `series`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `profile_title_exception_subject_item_idx` ON `profile_title_exception` (`mediaItemId`);--> statement-breakpoint
CREATE INDEX `profile_title_exception_subject_series_idx` ON `profile_title_exception` (`seriesId`);