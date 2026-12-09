CREATE TABLE `music_preference` (
	`profileId` varchar(64) NOT NULL,
	`country` varchar(2),
	`homeOrder` json,
	`homeHidden` json,
	`hero` varchar(32),
	`heroLeavesOutRequests` boolean NOT NULL DEFAULT true,
	`updatedAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `music_preference_profileId` PRIMARY KEY(`profileId`)
);
--> statement-breakpoint
ALTER TABLE `music_preference` ADD CONSTRAINT `music_preference_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;