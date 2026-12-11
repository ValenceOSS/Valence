CREATE TABLE `playlist_filing` (
	`profileId` varchar(64) NOT NULL,
	`playlistId` varchar(64) NOT NULL,
	`folderId` varchar(64) NOT NULL,
	CONSTRAINT `playlist_filing_profileId_playlistId_pk` PRIMARY KEY(`profileId`,`playlistId`)
);
--> statement-breakpoint
CREATE TABLE `playlist_folder` (
	`id` varchar(64) NOT NULL,
	`profileId` varchar(64) NOT NULL,
	`parentId` varchar(64),
	`name` mediumtext NOT NULL,
	`createdAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	`updatedAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `playlist_folder_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `playlist_filing` ADD CONSTRAINT `playlist_filing_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `playlist_filing` ADD CONSTRAINT `playlist_filing_playlistId_playlist_id_fk` FOREIGN KEY (`playlistId`) REFERENCES `playlist`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `playlist_filing` ADD CONSTRAINT `playlist_filing_folderId_playlist_folder_id_fk` FOREIGN KEY (`folderId`) REFERENCES `playlist_folder`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `playlist_folder` ADD CONSTRAINT `playlist_folder_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `playlist_folder` ADD CONSTRAINT `playlist_folder_parentId_playlist_folder_id_fk` FOREIGN KEY (`parentId`) REFERENCES `playlist_folder`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `playlist_filing_folder_idx` ON `playlist_filing` (`folderId`);--> statement-breakpoint
CREATE INDEX `playlist_folder_owner_idx` ON `playlist_folder` (`profileId`);