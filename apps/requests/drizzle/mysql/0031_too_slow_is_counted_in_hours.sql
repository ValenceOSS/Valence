ALTER TABLE `requests_give_up_rules` ADD `slow_hours` int;--> statement-breakpoint
UPDATE `requests_give_up_rules` SET `slow_hours` = `slow_days` * 24;--> statement-breakpoint
ALTER TABLE `requests_give_up_rules` DROP COLUMN `slow_days`;--> statement-breakpoint
UPDATE `requests_download_client` SET `give_up_rules` = JSON_REMOVE(JSON_SET(`give_up_rules`, '$.slowHours', CASE WHEN JSON_TYPE(JSON_EXTRACT(`give_up_rules`, '$.slowDays')) = 'NULL' THEN NULL ELSE CAST(JSON_UNQUOTE(JSON_EXTRACT(`give_up_rules`, '$.slowDays')) AS SIGNED) * 24 END), '$.slowDays') WHERE JSON_CONTAINS_PATH(`give_up_rules`, 'one', '$.slowDays');
