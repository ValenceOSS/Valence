CREATE TABLE `playlist_import` (
	`playlistId` varchar(64) NOT NULL,
	`source` mediumtext NOT NULL,
	`syncedAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `playlist_import_playlistId` PRIMARY KEY(`playlistId`)
);
--> statement-breakpoint
ALTER TABLE `playlist_import` ADD CONSTRAINT `playlist_import_playlistId_playlist_id_fk` FOREIGN KEY (`playlistId`) REFERENCES `playlist`(`id`) ON DELETE cascade ON UPDATE no action;