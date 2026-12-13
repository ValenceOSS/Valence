CREATE TABLE "home_preference" (
	"profileId" text PRIMARY KEY NOT NULL,
	"leftOutLibraryIds" jsonb,
	"leftOutGenres" jsonb,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "home_preference" ADD CONSTRAINT "home_preference_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;