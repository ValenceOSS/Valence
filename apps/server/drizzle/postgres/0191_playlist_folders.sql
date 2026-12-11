CREATE TABLE "playlist_filing" (
	"profileId" text NOT NULL,
	"playlistId" text NOT NULL,
	"folderId" text NOT NULL,
	CONSTRAINT "playlist_filing_profileId_playlistId_pk" PRIMARY KEY("profileId","playlistId")
);
--> statement-breakpoint
CREATE TABLE "playlist_folder" (
	"id" text PRIMARY KEY NOT NULL,
	"profileId" text NOT NULL,
	"parentId" text,
	"name" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "playlist_filing" ADD CONSTRAINT "playlist_filing_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_filing" ADD CONSTRAINT "playlist_filing_playlistId_playlist_id_fk" FOREIGN KEY ("playlistId") REFERENCES "public"."playlist"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_filing" ADD CONSTRAINT "playlist_filing_folderId_playlist_folder_id_fk" FOREIGN KEY ("folderId") REFERENCES "public"."playlist_folder"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_folder" ADD CONSTRAINT "playlist_folder_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_folder" ADD CONSTRAINT "playlist_folder_parentId_playlist_folder_id_fk" FOREIGN KEY ("parentId") REFERENCES "public"."playlist_folder"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "playlist_filing_folder_idx" ON "playlist_filing" USING btree ("folderId");--> statement-breakpoint
CREATE INDEX "playlist_folder_owner_idx" ON "playlist_folder" USING btree ("profileId");