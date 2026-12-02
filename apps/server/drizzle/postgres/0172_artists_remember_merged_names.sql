CREATE TABLE "music_artist_alias" (
	"libraryId" text NOT NULL,
	"nameKey" text NOT NULL,
	"name" text NOT NULL,
	"musicbrainzId" text,
	"artistId" text NOT NULL,
	"mergedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "music_artist_alias_libraryId_nameKey_pk" PRIMARY KEY("libraryId","nameKey")
);
--> statement-breakpoint
ALTER TABLE "music_artist_alias" ADD CONSTRAINT "music_artist_alias_libraryId_library_id_fk" FOREIGN KEY ("libraryId") REFERENCES "public"."library"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "music_artist_alias" ADD CONSTRAINT "music_artist_alias_artistId_music_artist_id_fk" FOREIGN KEY ("artistId") REFERENCES "public"."music_artist"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "music_artist_alias_artist_idx" ON "music_artist_alias" USING btree ("artistId");