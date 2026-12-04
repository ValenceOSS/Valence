CREATE TABLE `audiobook_follow` (
	`profileId` varchar(64) NOT NULL,
	`kind` varchar(32) NOT NULL,
	`key` varchar(255) NOT NULL,
	`name` mediumtext NOT NULL,
	`followedAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `audiobook_follow_profileId_kind_key_pk` PRIMARY KEY(`profileId`,`kind`,`key`)
);
--> statement-breakpoint
CREATE TABLE `audiobook_hidden` (
	`profileId` varchar(64) NOT NULL,
	`kind` varchar(32) NOT NULL,
	`key` varchar(255) NOT NULL,
	`name` mediumtext NOT NULL,
	`hiddenAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `audiobook_hidden_profileId_kind_key_pk` PRIMARY KEY(`profileId`,`kind`,`key`)
);
--> statement-breakpoint
CREATE TABLE `audiobook_series_seen` (
	`seriesAsin` varchar(64) NOT NULL,
	`asin` varchar(64) NOT NULL,
	`releaseDate` varchar(32),
	`seenAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `audiobook_series_seen_seriesAsin_asin_pk` PRIMARY KEY(`seriesAsin`,`asin`)
);
--> statement-breakpoint
CREATE TABLE `playlist_import` (
	`playlistId` varchar(64) NOT NULL,
	`source` mediumtext NOT NULL,
	`syncedAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `playlist_import_playlistId` PRIMARY KEY(`playlistId`)
);
--> statement-breakpoint
CREATE TABLE `podcast_follow` (
	`profileId` varchar(64) NOT NULL,
	`showKey` varchar(255) NOT NULL,
	`feedUrl` mediumtext NOT NULL,
	`title` mediumtext NOT NULL,
	`author` mediumtext,
	`artworkUrl` mediumtext,
	`followedAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `podcast_follow_profileId_showKey_pk` PRIMARY KEY(`profileId`,`showKey`)
);
--> statement-breakpoint
CREATE TABLE `podcast_progress` (
	`profileId` varchar(64) NOT NULL,
	`episodeKey` varchar(255) NOT NULL,
	`showKey` varchar(255) NOT NULL,
	`positionSeconds` int NOT NULL DEFAULT 0,
	`durationSeconds` int NOT NULL DEFAULT 0,
	`isFinished` boolean NOT NULL DEFAULT false,
	`updatedAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `podcast_progress_profileId_episodeKey_pk` PRIMARY KEY(`profileId`,`episodeKey`)
);
--> statement-breakpoint
CREATE TABLE `radio_station` (
	`profileId` varchar(64) NOT NULL,
	`stationKey` varchar(255) NOT NULL,
	`name` mediumtext NOT NULL,
	`streamUrl` mediumtext NOT NULL,
	`logoUrl` mediumtext,
	`country` varchar(255),
	`tags` mediumtext NOT NULL,
	`isFavourite` boolean NOT NULL DEFAULT false,
	`isOwn` boolean NOT NULL DEFAULT false,
	`playedAt` datetime(3),
	`keptAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `radio_station_profileId_stationKey_pk` PRIMARY KEY(`profileId`,`stationKey`)
);
--> statement-breakpoint
ALTER TABLE `audiobook_follow` ADD CONSTRAINT `audiobook_follow_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `audiobook_hidden` ADD CONSTRAINT `audiobook_hidden_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `playlist_import` ADD CONSTRAINT `playlist_import_playlistId_playlist_id_fk` FOREIGN KEY (`playlistId`) REFERENCES `playlist`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `podcast_follow` ADD CONSTRAINT `podcast_follow_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `podcast_progress` ADD CONSTRAINT `podcast_progress_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `radio_station` ADD CONSTRAINT `radio_station_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `podcast_progress_show_idx` ON `podcast_progress` (`profileId`,`showKey`);--> statement-breakpoint
CREATE INDEX `radio_station_played_idx` ON `radio_station` (`profileId`,`playedAt`);