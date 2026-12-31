import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import type { TrustBadgeProps } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/TrustBadge/TrustBadge.types";
import { t } from "@ValenceI18n/t";

/**
 * Who vouches for a plugin: Valence, a key this server trusts, or nobody.
 *
 * @param trust - Who signed it.
 * @param isAsking - Whether somebody is deciding to install it, which makes a missing signature loud.
 */
const TrustBadge = ({ trust, isAsking = false }: TrustBadgeProps) => (
  <Badge
    size="sm"
    soft
    icon={null}
    tone={
      trust === "official"
        ? "quiet"
        : trust === "trusted"
          ? "accent"
          : isAsking
            ? "error"
            : "warning"
    }
  >
    {trust === "official"
      ? t("common.official")
      : trust === "trusted"
        ? t("screens.pluginsPanel.trustBadge.keyYouTrust")
        : t("common.notSigned")}
  </Badge>
);

TrustBadge.displayName = "TrustBadge";

export { TrustBadge };
