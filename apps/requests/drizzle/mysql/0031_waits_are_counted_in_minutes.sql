ALTER TABLE `requests_give_up_rules` ADD `stalled_minutes` int;--> statement-breakpoint
ALTER TABLE `requests_give_up_rules` ADD `slow_minutes` int;--> statement-breakpoint
UPDATE `requests_give_up_rules` SET `stalled_minutes` = `stalled_hours` * 60, `slow_minutes` = `slow_days` * 1440;--> statement-breakpoint
ALTER TABLE `requests_give_up_rules` DROP COLUMN `stalled_hours`;--> statement-breakpoint
ALTER TABLE `requests_give_up_rules` DROP COLUMN `slow_days`;--> statement-breakpoint
UPDATE `requests_download_client` SET `give_up_rules` = JSON_REMOVE(JSON_SET(`give_up_rules`, '$.stalledMinutes', CASE WHEN JSON_TYPE(JSON_EXTRACT(`give_up_rules`, '$.stalledHours')) = 'NULL' THEN NULL ELSE CAST(JSON_UNQUOTE(JSON_EXTRACT(`give_up_rules`, '$.stalledHours')) AS SIGNED) * 60 END), '$.stalledHours') WHERE JSON_CONTAINS_PATH(`give_up_rules`, 'one', '$.stalledHours');--> statement-breakpoint
UPDATE `requests_download_client` SET `give_up_rules` = JSON_REMOVE(JSON_SET(`give_up_rules`, '$.slowMinutes', CASE WHEN JSON_TYPE(JSON_EXTRACT(`give_up_rules`, '$.slowDays')) = 'NULL' THEN NULL ELSE CAST(JSON_UNQUOTE(JSON_EXTRACT(`give_up_rules`, '$.slowDays')) AS SIGNED) * 1440 END), '$.slowDays') WHERE JSON_CONTAINS_PATH(`give_up_rules`, 'one', '$.slowDays');
