import type { PartyRole } from "@ValenceContracts/schemas/WatchParty";
import { t } from "@ValenceI18n/t";

const ROLE_NAMES: Readonly<Record<PartyRole, string>> = {
  host: t("common.partyPanel.host"),
  coHost: t("common.partyPanel.coHost"),
  guest: t("common.partyPanel.guest"),
};

export { ROLE_NAMES };
