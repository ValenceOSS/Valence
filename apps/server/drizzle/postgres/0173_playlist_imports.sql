CREATE TABLE "playlist_import" (
	"playlistId" text PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"syncedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "playlist_import" ADD CONSTRAINT "playlist_import_playlistId_playlist_id_fk" FOREIGN KEY ("playlistId") REFERENCES "public"."playlist"("id") ON DELETE cascade ON UPDATE no action;