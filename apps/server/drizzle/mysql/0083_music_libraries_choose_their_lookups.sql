ALTER TABLE `library` ADD `looksUpArtwork` boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `library` ADD `splitsArtistsOn` varchar(24) DEFAULT 'listed' NOT NULL;--> statement-breakpoint
ALTER TABLE `library` ADD `measuresLoudness` boolean DEFAULT true NOT NULL;