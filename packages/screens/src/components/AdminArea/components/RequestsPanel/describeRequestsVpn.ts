import { translateMessageIfAny } from "@ValenceI18n/translateMessageIfAny";
import { t } from "@ValenceI18n/t";
import { docsFor } from "@ValenceCore/functions/docsFor";
import type { RequestsOverview } from "@ValenceContracts/schemas/Requests";
import type { RequestsHealth } from "@ValenceScreens/components/AdminArea/components/RequestsPanel/RequestsHealth.types";

/**
 * Says how the VPN the requests service downloads through is, as a badge and the line beneath it.
 *
 * @param overview - What the server last heard from the service.
 * @returns The badge's words and tone, and the line to show with it.
 */
const describeRequestsVpn = (overview: RequestsOverview): RequestsHealth => {
  const vpn = overview.status?.vpn ?? null;

  if (vpn === null) {
    return {
      label: t("common.notChecked"),
      tone: "quiet",
      detail: t("screens.requestsPanel.describeRequestsVpn.nothingCanBeSaidAboutThe"),
    };
  }

  if (!vpn.isConfigured) {
    return {
      label: t("screens.requestsPanel.describeRequestsVpn.notSetUp"),
      tone: "quiet",
      detail: t("screens.requestsPanel.describeRequestsVpn.downloadsLeaveFromThisServersOwn"),
    };
  }

  if (vpn.isUp !== true) {
    return {
      label: t("screens.requestsPanel.describeRequestsVpn.down"),
      tone: "error",
      detail:
        translateMessageIfAny(vpn.problem) ??
        t("screens.requestsPanel.describeRequestsVpn.theTunnelIsDown"),
      help: docsFor(vpn.problemCode ?? "VpnDown"),
    };
  }

  const where = [vpn.publicAddress, vpn.country].filter((part) => part !== null);

  return {
    label: t("screens.requestsPanel.describeRequestsVpn.up"),
    tone: "success",
    detail:
      where.length === 0
        ? t("screens.requestsPanel.describeRequestsVpn.theTunnelIsUp")
        : t("screens.requestsPanel.describeRequestsVpn.theTunnelIsUpAndTraffic", {
            value: where.join(", "),
          }),
  };
};

export { describeRequestsVpn };
