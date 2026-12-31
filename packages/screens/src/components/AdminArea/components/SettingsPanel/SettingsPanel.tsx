import { ChapterTitlesCard } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesCard/ChapterTitlesCard";
import { PreRollCard } from "@ValenceScreens/components/AdminArea/components/PreRollCard/PreRollCard";
import { ServerCard } from "@ValenceScreens/components/AdminArea/components/SettingsPanel/components/ServerCard/ServerCard";
import { SignInCard } from "@ValenceScreens/components/AdminArea/components/SettingsPanel/components/SignInCard/SignInCard";
import { OnlineServicesCard } from "@ValenceScreens/components/AdminArea/components/SettingsPanel/components/OnlineServicesCard/OnlineServicesCard";
import type { SettingsPanelProps } from "@ValenceScreens/components/AdminArea/components/SettingsPanel/SettingsPanel.types";

/**
 * The server's own settings, a card for each part: the server itself, the screen people sign in
 * from, everything it reaches online, and the clip played before a title. Every setting saves as it
 * is changed.
 *
 * @param overview - What the server reports about itself, or null before it has answered.
 */
const SettingsPanel = ({ overview }: SettingsPanelProps) => (
  <div className="flex flex-col gap-4">
    <ServerCard overview={overview} />
    <SignInCard overview={overview} />
    <OnlineServicesCard overview={overview} />
    <ChapterTitlesCard />
    <PreRollCard />
  </div>
);

SettingsPanel.displayName = "SettingsPanel";

export { SettingsPanel };
