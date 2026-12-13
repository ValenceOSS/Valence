CREATE TABLE `home_preference` (
	`profileId` varchar(64) NOT NULL,
	`leftOutLibraryIds` json,
	`leftOutGenres` json,
	`updatedAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `home_preference_profileId` PRIMARY KEY(`profileId`)
);
--> statement-breakpoint
ALTER TABLE `home_preference` ADD CONSTRAINT `home_preference_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;