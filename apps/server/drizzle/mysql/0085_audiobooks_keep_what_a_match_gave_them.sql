ALTER TABLE `book` ADD `subtitle` mediumtext;--> statement-breakpoint
ALTER TABLE `book` ADD `publisher` mediumtext;--> statement-breakpoint
ALTER TABLE `book` ADD `language` varchar(64);--> statement-breakpoint
ALTER TABLE `book` ADD `keptFields` json;--> statement-breakpoint
ALTER TABLE `book` ADD `matchedChapters` json;--> statement-breakpoint
ALTER TABLE `book` ADD `matchState` varchar(16);--> statement-breakpoint
ALTER TABLE `book` ADD `isAbridged` boolean;