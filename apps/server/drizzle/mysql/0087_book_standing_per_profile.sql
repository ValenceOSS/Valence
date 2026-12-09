CREATE TABLE `book_standing` (
	`profileId` varchar(64) NOT NULL,
	`bookId` varchar(64) NOT NULL,
	`status` varchar(16) NOT NULL,
	`note` varchar(500),
	`droppedAt` double,
	`updatedAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `book_standing_profileId_bookId_pk` PRIMARY KEY(`profileId`,`bookId`)
);
--> statement-breakpoint
ALTER TABLE `book_standing` ADD CONSTRAINT `book_standing_profileId_viewer_profile_id_fk` FOREIGN KEY (`profileId`) REFERENCES `viewer_profile`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `book_standing` ADD CONSTRAINT `book_standing_bookId_book_id_fk` FOREIGN KEY (`bookId`) REFERENCES `book`(`id`) ON DELETE cascade ON UPDATE no action;