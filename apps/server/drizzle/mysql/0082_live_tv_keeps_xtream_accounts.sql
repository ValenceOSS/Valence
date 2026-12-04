ALTER TABLE `live_channel` ADD `adult` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `live_channel` ADD `archiveDays` int;--> statement-breakpoint
ALTER TABLE `live_source` ADD `xtream` json;