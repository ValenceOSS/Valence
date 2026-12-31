import { useState } from "react";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import type { InstallPreview } from "@ValenceContracts/schemas/Plugin";
import { InstallReview } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/InstallReviewDialog/components/InstallReview/InstallReview";
import { nothing } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/nothing";
import type { PluginsPictureProps } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/PluginsVignette/components/PluginsPicture/PluginsPicture.types";

const PREVIEW: InstallPreview = {
  token: "lyrics",
  permissionsHash: "lyrics",
  trust: "unsigned",
  warnings: [],
  replacesVersion: null,
  plugin: {
    id: "lyrics",
    name: "Lyrics",
    version: "1.4.0",
    description: "Words for every song, in time with it.",
    author: "Sam",
    homepage: null,
    iconUrl: null,
    trust: "unsigned",
    isSuitableForChildren: false,
    permissions: [
      { kind: "network", hosts: ["lyrics.example"] },
      { kind: "library", access: "read" },
    ],
    pages: [],
    panels: [],
    themes: [],
    schedules: [],
    events: [],
    downloadClients: [],
    sources: [],
  },
};

/**
 * The app's own last look before a plugin nobody vouches for is installed, saying what it may touch;
 * pointed at, its risk is understood and it can be installed anyway.
 *
 * @param isUnderstood - Whether the risk has been understood.
 */
const PluginsPicture = ({ isUnderstood = false }: PluginsPictureProps) => {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);

  return (
    <div ref={setFrame} className="absolute -bottom-4 left-0 h-[34rem] w-[40rem] text-left">
      {frame === null ? null : (
        <Dialog open instant onOpenChange={nothing} container={frame}>
          <InstallReview
            preview={PREVIEW}
            isUnderstood={isUnderstood}
            onUnderstood={nothing}
            isInstalling={false}
            onCancel={nothing}
            onInstall={nothing}
          />
        </Dialog>
      )}
    </div>
  );
};

PluginsPicture.displayName = "PluginsPicture";

export { PluginsPicture };
