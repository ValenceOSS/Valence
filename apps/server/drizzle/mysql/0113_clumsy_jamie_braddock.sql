CREATE TABLE `recent_search` (
	`id` varchar(64) NOT NULL,
	`profileId` varchar(64) NOT NULL,
	`words` varchar(255) NOT NULL,
	`wordsKey` varchar(255) NOT NULL,
	`searchedAt` datetime(3) NOT NULL,
	CONSTRAINT `recent_search_id` PRIMARY KEY(`id`),
	CONSTRAINT `recent_search_profile_words_idx` UNIQUE(`profileId`,`wordsKey`)
);
--> statement-breakpoint
ALTER TABLE `recent_search` ADD CONSTRAINT `recent_search_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `recent_search_profile_recent_idx` ON `recent_search` (`profileId`,`searchedAt`);