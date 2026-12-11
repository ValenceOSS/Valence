CREATE TABLE "song_link" (
	"key" text PRIMARY KEY NOT NULL,
	"mediaItemId" text NOT NULL,
	"linkedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "song_link" ADD CONSTRAINT "song_link_mediaItemId_media_item_id_fk" FOREIGN KEY ("mediaItemId") REFERENCES "public"."media_item"("id") ON DELETE cascade ON UPDATE no action;