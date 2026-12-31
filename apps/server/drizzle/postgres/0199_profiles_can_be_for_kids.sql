CREATE TABLE "profile_title_exception" (
	"id" text PRIMARY KEY NOT NULL,
	"profileId" text NOT NULL,
	"mediaItemId" text,
	"seriesId" text,
	"effect" text NOT NULL,
	"setAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "profile_title_exception_one_subject" CHECK (num_nonnulls("profile_title_exception"."mediaItemId", "profile_title_exception"."seriesId") = 1),
	CONSTRAINT "profile_title_exception_effect" CHECK ("profile_title_exception"."effect" in ('allow', 'deny'))
);
--> statement-breakpoint
ALTER TABLE "viewer_profile" ADD COLUMN "isKids" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "viewer_profile" ADD COLUMN "hidesExplicitMusic" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "viewer_profile" ADD COLUMN "mayJoinParties" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "viewer_profile" ADD COLUMN "mayChangeSettings" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "profile_title_exception" ADD CONSTRAINT "profile_title_exception_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_title_exception" ADD CONSTRAINT "profile_title_exception_mediaItemId_media_item_id_fk" FOREIGN KEY ("mediaItemId") REFERENCES "public"."media_item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_title_exception" ADD CONSTRAINT "profile_title_exception_seriesId_series_id_fk" FOREIGN KEY ("seriesId") REFERENCES "public"."series"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "profile_title_exception_item_idx" ON "profile_title_exception" USING btree ("profileId","mediaItemId") WHERE "profile_title_exception"."mediaItemId" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "profile_title_exception_series_idx" ON "profile_title_exception" USING btree ("profileId","seriesId") WHERE "profile_title_exception"."seriesId" is not null;--> statement-breakpoint
CREATE INDEX "profile_title_exception_subject_item_idx" ON "profile_title_exception" USING btree ("mediaItemId");--> statement-breakpoint
CREATE INDEX "profile_title_exception_subject_series_idx" ON "profile_title_exception" USING btree ("seriesId");