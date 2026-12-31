import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { t } from "@ValenceI18n/t";
import type { BrowserPlayerGap } from "@ValenceClient/playback/BrowserPlayerGap";
import type { BrowserPlayerStatusProps } from "@ValenceScreens/components/AccountArea/components/DevicePlaybackRows/components/BrowserPlayerStatus/BrowserPlayerStatus.types";

const GAPS: Record<BrowserPlayerGap, string> = {
  address: t("screens.accountArea.browserPlayer.needsASecureAddress"),
  decoder: t("screens.accountArea.browserPlayer.cannotDecodeVideoItself"),
  streaming: t("screens.accountArea.browserPlayer.cannotStreamIntoItsOwnPlayer"),
  gpu: t("screens.accountArea.browserPlayer.needsWebGpu"),
  codecs: t("screens.accountArea.browserPlayer.decodesNoVideoFormats"),
};

/**
 * Whether Valence's own player works in this browser, as a badge: checking while the browser is
 * asked, supported where it works, partly supported where it works only in part, and not supported
 * where it does not, those two followed by what stands in its way.
 *
 * @param player - What the browser answered.
 */
const BrowserPlayerStatus = ({ player }: BrowserPlayerStatusProps) => {
  switch (player.state) {
    case "checking":
      return (
        <Badge size="sm" tone="working">
          {t("screens.accountArea.browserPlayer.checkingThisBrowser")}
        </Badge>
      );
    case "ready":
      return (
        <Badge size="sm" tone="success">
          {t("screens.accountArea.browserPlayer.supportedHere")}
        </Badge>
      );
    case "partial":
    case "missing":
      return (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Badge size="sm" tone={player.state === "partial" ? "warning" : "ended"}>
            {t(
              player.state === "partial"
                ? "screens.accountArea.browserPlayer.partlySupportedHere"
                : "screens.accountArea.browserPlayer.notSupportedHere",
            )}
          </Badge>
          <span>{GAPS[player.gap]}</span>
        </span>
      );
  }
};

BrowserPlayerStatus.displayName = "BrowserPlayerStatus";

export { BrowserPlayerStatus };
