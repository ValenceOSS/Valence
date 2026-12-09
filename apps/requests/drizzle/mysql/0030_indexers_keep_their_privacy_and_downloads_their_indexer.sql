ALTER TABLE `requests_indexer` ADD `privacy` varchar(32);--> statement-breakpoint
ALTER TABLE `requests_download` ADD `indexer_id` char(36);