CREATE TABLE "music_played_from" (
	"profileId" text NOT NULL,
	"kind" text NOT NULL,
	"refId" text NOT NULL,
	"playedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "music_played_from_profileId_kind_refId_pk" PRIMARY KEY("profileId","kind","refId")
);
--> statement-breakpoint
ALTER TABLE "music_played_from" ADD CONSTRAINT "music_played_from_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "music_played_from_recent_idx" ON "music_played_from" USING btree ("profileId","playedAt");