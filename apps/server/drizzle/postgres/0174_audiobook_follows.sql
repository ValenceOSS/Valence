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
ALTER TABLE "audiobook_follow" ADD CONSTRAINT "audiobook_follow_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audiobook_hidden" ADD CONSTRAINT "audiobook_hidden_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;