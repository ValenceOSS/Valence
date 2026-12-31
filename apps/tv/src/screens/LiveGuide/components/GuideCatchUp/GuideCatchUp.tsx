import { useMenuToClose } from "@ValenceTv/navigation/useMenuToClose";
import { CatchUpPanel } from "@ValenceTv/screens/LivePlayer/components/CatchUpPanel/CatchUpPanel";
import { channelTagsOf } from "@ValenceClient/live/channelTagsOf";
import { t } from "@ValenceI18n/t";
import type { GuideCatchUpProps } from "@ValenceTv/screens/LiveGuide/components/GuideCatchUp/GuideCatchUp.types";

/**
 * A channel's earlier programmes over the guide, titled by the channel, on a sheet with the guide
 * dimmed behind it. Menu closes it rather than leaving the app, which it would do from a part of the
 * bar on an Apple TV.
 *
 * @param channel - The channel.
 * @param now - The time now, to name the days by.
 * @param onPlay - Told which programme to play from its start.
 * @param onClose - Told to put it away.
 */
const GuideCatchUp = ({ channel, now, onPlay, onClose }: GuideCatchUpProps) => {
  useMenuToClose(onClose);

  return (
    <CatchUpPanel
      channelId={channel.id}
      now={now}
      playing={null}
      isOverAPage
      title={t("screens.liveTvPage.nameCatchUp", { name: channelTagsOf(channel.name).name })}
      onPlay={onPlay}
      onBackToLive={onClose}
    />
  );
};

GuideCatchUp.displayName = "GuideCatchUp";

export { GuideCatchUp };
