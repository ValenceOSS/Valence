CREATE TABLE "recent_search" (
	"id" text PRIMARY KEY NOT NULL,
	"profileId" text NOT NULL,
	"words" text NOT NULL,
	"wordsKey" text NOT NULL,
	"searchedAt" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "recent_search" ADD CONSTRAINT "recent_search_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "recent_search_profile_words_idx" ON "recent_search" USING btree ("profileId","wordsKey");--> statement-breakpoint
CREATE INDEX "recent_search_profile_recent_idx" ON "recent_search" USING btree ("profileId","searchedAt");