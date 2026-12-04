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
ALTER TABLE `audiobook_follow` ADD CONSTRAINT `audiobook_follow_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `audiobook_hidden` ADD CONSTRAINT `audiobook_hidden_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;