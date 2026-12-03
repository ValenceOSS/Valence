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
ALTER TABLE `podcast_follow` ADD CONSTRAINT `podcast_follow_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `podcast_progress` ADD CONSTRAINT `podcast_progress_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `radio_station` ADD CONSTRAINT `radio_station_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `podcast_progress_show_idx` ON `podcast_progress` (`profileId`,`showKey`);--> statement-breakpoint
CREATE INDEX `radio_station_played_idx` ON `radio_station` (`profileId`,`playedAt`);