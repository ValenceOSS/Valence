import { HistoryArrows } from "@ValenceLabs/core/components/HistoryArrows/HistoryArrows";
import { t } from "@ValenceI18n/t";
import { useHistoryWays } from "@ValenceScreens/desktop/useHistoryWays";
import type { ShellHistoryProps } from "@ValenceScreens/components/AppShell/components/ShellHistory/ShellHistory.types";

/**
 * A back and a forward button beside Valence's name, for a browser's history, each dimmed where
 * there is nowhere to go. The desktop app has its own in its window's bar, so they are hidden there.
 *
 * @param history - The history they go through.
 */
const ShellHistory = ({ history }: ShellHistoryProps) => {
  const ways = useHistoryWays(history);

  return (
    <HistoryArrows
      canGoBack={ways.canGoBack}
      canGoForward={ways.canGoForward}
      onBack={ways.back}
      onForward={ways.forward}
      backLabel={t("common.goBack")}
      forwardLabel={t("screens.windowBar.goForward")}
      className="in-data-[valence-desktop=true]:hidden"
    />
  );
};

ShellHistory.displayName = "ShellHistory";

export { ShellHistory };
