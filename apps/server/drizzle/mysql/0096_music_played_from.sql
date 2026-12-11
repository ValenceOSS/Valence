CREATE TABLE `music_played_from` (
	`profileId` varchar(64) NOT NULL,
	`kind` varchar(16) NOT NULL,
	`refId` varchar(200) NOT NULL,
	`playedAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `music_played_from_profileId_kind_refId_pk` PRIMARY KEY(`profileId`,`kind`,`refId`)
);
--> statement-breakpoint
ALTER TABLE `music_played_from` ADD CONSTRAINT `music_played_from_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `music_played_from_recent_idx` ON `music_played_from` (`profileId`,`playedAt`);