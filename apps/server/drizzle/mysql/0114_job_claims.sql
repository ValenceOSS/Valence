ALTER TABLE `queued_job` ADD `claimedBy` varchar(36);--> statement-breakpoint
ALTER TABLE `queued_job` ADD `heardFromAt` datetime(3);