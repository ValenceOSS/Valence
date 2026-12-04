CREATE TABLE `music_artist_alias` (
	`libraryId` varchar(64) NOT NULL,
	`nameKey` varchar(512) NOT NULL,
	`name` mediumtext NOT NULL,
	`musicbrainzId` mediumtext,
	`artistId` varchar(64) NOT NULL,
	`mergedAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `music_artist_alias_libraryId_nameKey_pk` PRIMARY KEY(`libraryId`,`nameKey`)
);
--> statement-breakpoint
ALTER TABLE `music_artist_alias` ADD CONSTRAINT `music_artist_alias_libraryId_library_id_fk` FOREIGN KEY (`libraryId`) REFERENCES `library`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `music_artist_alias` ADD CONSTRAINT `music_artist_alias_artistId_music_artist_id_fk` FOREIGN KEY (`artistId`) REFERENCES `music_artist`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `music_artist_alias_artist_idx` ON `music_artist_alias` (`artistId`);