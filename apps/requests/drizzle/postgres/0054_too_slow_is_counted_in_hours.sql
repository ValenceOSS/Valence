ALTER TABLE "valence_requests"."give_up_rules" ADD COLUMN "slow_hours" integer;--> statement-breakpoint
UPDATE "valence_requests"."give_up_rules" SET "slow_hours" = "slow_days" * 24;--> statement-breakpoint
ALTER TABLE "valence_requests"."give_up_rules" DROP COLUMN "slow_days";--> statement-breakpoint
UPDATE "valence_requests"."download_client" SET "give_up_rules" = ("give_up_rules" - 'slowDays') || jsonb_build_object('slowHours', ("give_up_rules" ->> 'slowDays')::integer * 24) WHERE "give_up_rules" -> 'slowDays' IS NOT NULL;
