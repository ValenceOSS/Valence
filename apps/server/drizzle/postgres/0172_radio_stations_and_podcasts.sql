CREATE TABLE "podcast_follow" (
	"profileId" text NOT NULL,
	"showKey" text NOT NULL,
	"feedUrl" text NOT NULL,
	"title" text NOT NULL,
	"author" text,
	"artworkUrl" text,
	"followedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "podcast_follow_profileId_showKey_pk" PRIMARY KEY("profileId","showKey")
);
--> statement-breakpoint
CREATE TABLE "podcast_progress" (
	"profileId" text NOT NULL,
	"episodeKey" text NOT NULL,
	"showKey" text NOT NULL,
	"positionSeconds" integer DEFAULT 0 NOT NULL,
	"durationSeconds" integer DEFAULT 0 NOT NULL,
	"isFinished" boolean DEFAULT false NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "podcast_progress_profileId_episodeKey_pk" PRIMARY KEY("profileId","episodeKey")
);
--> statement-breakpoint
CREATE TABLE "radio_station" (
	"profileId" text NOT NULL,
	"stationKey" text NOT NULL,
	"name" text NOT NULL,
	"streamUrl" text NOT NULL,
	"logoUrl" text,
	"country" text,
	"tags" text NOT NULL,
	"isFavourite" boolean DEFAULT false NOT NULL,
	"isOwn" boolean DEFAULT false NOT NULL,
	"playedAt" timestamp,
	"keptAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "radio_station_profileId_stationKey_pk" PRIMARY KEY("profileId","stationKey")
);
--> statement-breakpoint
ALTER TABLE "podcast_follow" ADD CONSTRAINT "podcast_follow_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "podcast_progress" ADD CONSTRAINT "podcast_progress_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "radio_station" ADD CONSTRAINT "radio_station_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "podcast_progress_show_idx" ON "podcast_progress" USING btree ("profileId","showKey");--> statement-breakpoint
CREATE INDEX "radio_station_played_idx" ON "radio_station" USING btree ("profileId","playedAt");