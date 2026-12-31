CREATE TABLE `profile_screen_time` (
	`profileId` varchar(64) NOT NULL,
	`weekdayMinutes` int,
	`weekendMinutes` int,
	`bedtimeFrom` int,
	`bedtimeUntil` int,
	`counts` varchar(10) NOT NULL DEFAULT 'everything',
	`whenTimeIsUp` varchar(8) NOT NULL DEFAULT 'finish',
	`lateUntil` datetime(3),
	`setAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `profile_screen_time_profileId` PRIMARY KEY(`profileId`)
);
--> statement-breakpoint
CREATE TABLE `screen_time_day` (
	`profileId` varchar(64) NOT NULL,
	`day` varchar(10) NOT NULL,
	`videoSeconds` int NOT NULL DEFAULT 0,
	`musicSeconds` int NOT NULL DEFAULT 0,
	`booksSeconds` int NOT NULL DEFAULT 0,
	`readingSeconds` int NOT NULL DEFAULT 0,
	`extraSeconds` int NOT NULL DEFAULT 0,
	CONSTRAINT `screen_time_day_profileId_day_pk` PRIMARY KEY(`profileId`,`day`)
);
--> statement-breakpoint
ALTER TABLE `profile_screen_time` ADD CONSTRAINT `profile_screen_time_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `screen_time_day` ADD CONSTRAINT `screen_time_day_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;