CREATE TABLE "media_on_screen" (
	"mediaItemId" text PRIMARY KEY NOT NULL,
	"faces" jsonb,
	"facesOf" text,
	"facesAgainAfter" timestamp,
	"songs" jsonb,
	"songsOf" text,
	"songsAgainAfter" timestamp
);
--> statement-breakpoint
ALTER TABLE "viewer_profile" ADD COLUMN "showsOnScreen" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "media_on_screen" ADD CONSTRAINT "media_on_screen_mediaItemId_media_item_id_fk" FOREIGN KEY ("mediaItemId") REFERENCES "public"."media_item"("id") ON DELETE cascade ON UPDATE no action;