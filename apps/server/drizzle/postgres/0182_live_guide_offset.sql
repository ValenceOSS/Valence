CREATE TABLE "live_guide_offset" (
	"scope" text NOT NULL,
	"key" text NOT NULL,
	"minutes" integer NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "live_guide_offset_scope_key_pk" PRIMARY KEY("scope","key")
);
