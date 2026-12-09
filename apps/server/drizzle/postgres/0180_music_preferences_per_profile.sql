CREATE TABLE "music_preference" (
	"profileId" text PRIMARY KEY NOT NULL,
	"country" text,
	"homeOrder" jsonb,
	"homeHidden" jsonb,
	"hero" text,
	"heroLeavesOutRequests" boolean DEFAULT true NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "music_preference" ADD CONSTRAINT "music_preference_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;