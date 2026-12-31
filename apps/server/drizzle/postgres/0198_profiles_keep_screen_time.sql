CREATE TABLE "profile_screen_time" (
	"profileId" text PRIMARY KEY NOT NULL,
	"weekdayMinutes" integer,
	"weekendMinutes" integer,
	"bedtimeFrom" integer,
	"bedtimeUntil" integer,
	"counts" text DEFAULT 'everything' NOT NULL,
	"whenTimeIsUp" text DEFAULT 'finish' NOT NULL,
	"lateUntil" timestamp,
	"setAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "screen_time_day" (
	"profileId" text NOT NULL,
	"day" text NOT NULL,
	"videoSeconds" integer DEFAULT 0 NOT NULL,
	"musicSeconds" integer DEFAULT 0 NOT NULL,
	"booksSeconds" integer DEFAULT 0 NOT NULL,
	"readingSeconds" integer DEFAULT 0 NOT NULL,
	"extraSeconds" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "screen_time_day_profileId_day_pk" PRIMARY KEY("profileId","day")
);
--> statement-breakpoint
ALTER TABLE "profile_screen_time" ADD CONSTRAINT "profile_screen_time_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "screen_time_day" ADD CONSTRAINT "screen_time_day_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;