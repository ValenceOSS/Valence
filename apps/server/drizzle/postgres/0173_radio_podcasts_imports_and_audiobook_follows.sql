CREATE TABLE "audiobook_follow" (
	"profileId" text NOT NULL,
	"kind" text NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"followedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "audiobook_follow_profileId_kind_key_pk" PRIMARY KEY("profileId","kind","key")
);
--> statement-breakpoint
CREATE TABLE "audiobook_hidden" (
	"profileId" text NOT NULL,
	"kind" text NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"hiddenAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "audiobook_hidden_profileId_kind_key_pk" PRIMARY KEY("profileId","kind","key")
);
--> statement-breakpoint
CREATE TABLE "audiobook_series_seen" (
	"seriesAsin" text NOT NULL,
	"asin" text NOT NULL,
	"releaseDate" text,
	"seenAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "audiobook_series_seen_seriesAsin_asin_pk" PRIMARY KEY("seriesAsin","asin")
);
--> statement-breakpoint
CREATE TABLE "playlist_import" (
	"playlistId" text PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"syncedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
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
ALTER TABLE "audiobook_follow" ADD CONSTRAINT "audiobook_follow_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audiobook_hidden" ADD CONSTRAINT "audiobook_hidden_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_import" ADD CONSTRAINT "playlist_import_playlistId_playlist_id_fk" FOREIGN KEY ("playlistId") REFERENCES "public"."playlist"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "podcast_follow" ADD CONSTRAINT "podcast_follow_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "podcast_progress" ADD CONSTRAINT "podcast_progress_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "radio_station" ADD CONSTRAINT "radio_station_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "podcast_progress_show_idx" ON "podcast_progress" USING btree ("profileId","showKey");--> statement-breakpoint
CREATE INDEX "radio_station_played_idx" ON "radio_station" USING btree ("profileId","playedAt");