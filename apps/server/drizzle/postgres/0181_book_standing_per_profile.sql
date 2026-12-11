CREATE TABLE "book_standing" (
	"profileId" text NOT NULL,
	"bookId" text NOT NULL,
	"status" text NOT NULL,
	"note" text,
	"droppedAt" double precision,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "book_standing_profileId_bookId_pk" PRIMARY KEY("profileId","bookId")
);
--> statement-breakpoint
ALTER TABLE "book_standing" ADD CONSTRAINT "book_standing_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "book_standing" ADD CONSTRAINT "book_standing_bookId_book_id_fk" FOREIGN KEY ("bookId") REFERENCES "public"."book"("id") ON DELETE cascade ON UPDATE no action;