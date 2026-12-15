ALTER TABLE `requests_media_request` ADD `asin` varchar(20);--> statement-breakpoint
ALTER TABLE `requests_media_request` ADD CONSTRAINT `media_request_audiobook` UNIQUE(`kind`,`asin`);