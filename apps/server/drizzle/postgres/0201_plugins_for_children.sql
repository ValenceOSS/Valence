CREATE TABLE "plugin_kept_from_child" (
	"pluginId" text NOT NULL,
	"profileId" text NOT NULL,
	"turnedOffAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "plugin_kept_from_child_pluginId_profileId_pk" PRIMARY KEY("pluginId","profileId")
);
--> statement-breakpoint
ALTER TABLE "plugin_kept_from_child" ADD CONSTRAINT "plugin_kept_from_child_pluginId_plugin_installation_id_fk" FOREIGN KEY ("pluginId") REFERENCES "public"."plugin_installation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plugin_kept_from_child" ADD CONSTRAINT "plugin_kept_from_child_profileId_viewer_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."viewer_profile"("id") ON DELETE cascade ON UPDATE no action;