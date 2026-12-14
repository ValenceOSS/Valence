CREATE TABLE "watch_tally" (
	"profileId" text NOT NULL,
	"mediaItemId" text NOT NULL,
	"secondsWatched" real DEFAULT 0 NOT NULL,
	"timesFinished" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "watch_tally_profileId_mediaItemId_pk" PRIMARY KEY("profileId","mediaItemId")
);
--> statement-breakpoint
ALTER TABLE "watch_tally" ADD CONSTRAINT "watch_tally_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watch_tally" ADD CONSTRAINT "watch_tally_mediaItemId_media_item_id_fk" FOREIGN KEY ("mediaItemId") REFERENCES "public"."media_item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "watch_tally_item_idx" ON "watch_tally" USING btree ("mediaItemId");