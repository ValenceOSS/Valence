import { Play as PlayIcon } from "@keyline-icons/react/fill";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { ShareBar } from "@ValenceLabs/core/components/ShareBar/ShareBar";
import { PLAYBACK_MODES } from "@ValenceContracts/functions/describePlaybackMode";
import { PLAYBACK_DELIVERIES } from "@ValenceScreens/admin/PLAYBACK_DELIVERIES";
import { t } from "@ValenceI18n/t";
import type { PlaybackModeShareProps } from "@ValenceScreens/components/AdminArea/components/PlaybackModeShare/PlaybackModeShare.types";

const SHARE = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 0 });

/**
 * How plays reached their devices: sent as the file lies, repackaged, with the sound converted, or
 * converted whole.
 *
 * @param modes - How many plays were delivered each way.
 */
const PlaybackModeShare = ({ modes }: PlaybackModeShareProps) => {
  const plays = PLAYBACK_MODES.reduce((sum, mode) => sum + modes[mode], 0);

  if (plays === 0) {
    return (
      <EmptyState
        size="compact"
        icon={PlayIcon}
        title={t("screens.adminArea.playbackModeShare.nothingWasPlayedInThisRange")}
      />
    );
  }

  return (
    <ShareBar
      label={t("screens.adminArea.playbackModeShare.howPlaysReachedTheirDevices")}
      headline={false}
      format={(amount, share) => `${amount.toLocaleString()} · ${SHARE.format(share)}`}
      parts={PLAYBACK_MODES.filter((mode) => modes[mode] > 0).map((mode) => ({
        id: mode,
        label: PLAYBACK_DELIVERIES[mode].label,
        amount: modes[mode],
      }))}
    />
  );
};

PlaybackModeShare.displayName = "PlaybackModeShare";

export { PlaybackModeShare };
