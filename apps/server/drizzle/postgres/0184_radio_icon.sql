CREATE TABLE "radio_icon" (
	"stationKey" text NOT NULL,
	"ownerId" text NOT NULL,
	"url" text,
	"pictureName" text,
	"setAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "radio_icon_stationKey_ownerId_pk" PRIMARY KEY("stationKey","ownerId")
);
