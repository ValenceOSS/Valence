import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { Shuffle as ShuffleIcon } from "@keyline-icons/react";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { DiscordStatusCard } from "@ValenceScreens/components/DiscordSettings/components/DiscordStatusCard/DiscordStatusCard";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { PanelCardAction } from "@ValenceScreens/components/PanelCardAction/PanelCardAction";
import { useDiscordSamples } from "@ValenceScreens/components/DiscordSettings/components/DiscordPreview/useDiscordSamples";
import { theDiscordPreview } from "@ValenceScreens/components/DiscordSettings/components/DiscordPreview/theDiscordPreview";
import { theCardOf } from "@ValenceScreens/components/DiscordSettings/components/DiscordPreview/theCardOf";
import type { PreviewState } from "@ValenceScreens/components/DiscordSettings/components/DiscordPreview/theDiscordPreview";
import type { DiscordPreviewProps } from "@ValenceScreens/components/DiscordSettings/components/DiscordPreview/DiscordPreview.types";
import { theBuildInfo } from "@ValenceClient/about/theBuildInfo";
import { t } from "@ValenceI18n/t";

const STATES = [
  { id: "film", label: t("common.film") },
  { id: "episode", label: t("common.episode") },
  { id: "music", label: t("common.music") },
  { id: "paused", label: t("common.paused") },
  { id: "party", label: t("common.partyMenu.watchParty") },
  { id: "browsing", label: t("screens.discordPreview.browsing") },
] as const satisfies readonly { id: PreviewState; label: string }[];

/**
 * What somebody's Discord status would look like with the settings as they stand, before they are
 * saved: the card on their Discord profile, for each state in turn, with a real film, episode and
 * track from this server.
 *
 * It is built by the same steps that build the real status, so what it shows is what Discord would
 * be sent. The card is Valence's own drawing of Discord's, close but not exact.
 *
 * @param settings - The Discord settings as they would be saved.
 */
const DiscordPreview = ({ settings }: DiscordPreviewProps) => {
  const [state, setState] = useState<PreviewState>("film");
  const [direction, setDirection] = useState<1 | -1>(1);
  const [now] = useState(Date.now);
  const samples = useDiscordSamples();
  const libraries = useQuery(libraryQueries.all());
  const activity = theDiscordPreview(
    state,
    samples,
    settings,
    now,
    theBuildInfo(),
    (libraryId) => libraries.data?.find((library) => library.id === libraryId)?.kind ?? null,
  );

  return (
    <Card
      title={t("screens.adminArea.mediaTitlePage.showInTheApp")}
      actions={
        <PanelCardAction
          icon={ShuffleIcon}
          onClick={() => {
            setDirection(1);
            samples.pickAgain();
          }}
        >
          {t("screens.discordPreview.randomisePreviewMedia")}
        </PanelCardAction>
      }
    >
      <div className="flex flex-col items-center gap-5 px-4 pb-5 pt-4">
        <ToggleGroup
          size="sm"
          label={t("screens.adminArea.mediaTitlePage.showInTheApp")}
          value={state}
          onValueChange={(chosen) => {
            const from = STATES.findIndex((one) => one.id === state);
            const to = STATES.findIndex((one) => one.id === chosen);

            setDirection(to < from ? -1 : 1);
            setState(STATES[to]?.id ?? "film");
          }}
        >
          {STATES.map((one) => (
            <Toggle key={one.id} value={one.id}>
              {one.label}
            </Toggle>
          ))}
        </ToggleGroup>

        {activity === null ? (
          <p className="py-6 text-sm text-muted">
            {t("screens.discordPreview.nothingShowsOnDiscord")}
          </p>
        ) : (
          <DiscordStatusCard
            {...theCardOf(activity, now)}
            direction={direction}
            className="w-full max-w-[432px]"
          />
        )}
      </div>
    </Card>
  );
};

DiscordPreview.displayName = "DiscordPreview";

export { DiscordPreview };
