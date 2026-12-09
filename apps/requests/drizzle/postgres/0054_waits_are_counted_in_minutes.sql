ALTER TABLE "valence_requests"."give_up_rules" ADD COLUMN "stalled_minutes" integer;--> statement-breakpoint
ALTER TABLE "valence_requests"."give_up_rules" ADD COLUMN "slow_minutes" integer;--> statement-breakpoint
UPDATE "valence_requests"."give_up_rules" SET "stalled_minutes" = "stalled_hours" * 60, "slow_minutes" = "slow_days" * 1440;--> statement-breakpoint
ALTER TABLE "valence_requests"."give_up_rules" DROP COLUMN "stalled_hours";--> statement-breakpoint
ALTER TABLE "valence_requests"."give_up_rules" DROP COLUMN "slow_days";--> statement-breakpoint
UPDATE "valence_requests"."download_client" SET "give_up_rules" = ("give_up_rules" - 'stalledHours') || jsonb_build_object('stalledMinutes', ("give_up_rules" ->> 'stalledHours')::integer * 60) WHERE "give_up_rules" -> 'stalledHours' IS NOT NULL;--> statement-breakpoint
UPDATE "valence_requests"."download_client" SET "give_up_rules" = ("give_up_rules" - 'slowDays') || jsonb_build_object('slowMinutes', ("give_up_rules" ->> 'slowDays')::integer * 1440) WHERE "give_up_rules" -> 'slowDays' IS NOT NULL;
