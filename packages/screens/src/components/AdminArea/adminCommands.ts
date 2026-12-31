import { t } from "@ValenceI18n/t";
import type { AdminPanelId } from "@ValenceScreens/components/AdminArea/adminSections";

const ADMIN_COMMANDS = [
  { id: "addLibrary", panel: "libraries", label: t("common.addLibrary") },
  {
    id: "reEncode",
    panel: "encoding",
    label: t("screens.adminArea.encodingPanel.reEncodeSomething"),
  },
  {
    id: "makeNextCopy",
    panel: "encoding",
    label: t("screens.adminArea.preTranscodingCard.makeTheNextCopyNow"),
  },
  { id: "addAccount", panel: "accounts", label: t("screens.addAccountDialog.addAnAccount") },
  { id: "createRole", panel: "roles", label: t("screens.adminArea.rolesPanel.createRole") },
  {
    id: "checkRequests",
    panel: "requests",
    label: t("screens.adminArea.requestsPanel.checkNow"),
  },
  {
    id: "connectApp",
    panel: "requests",
    label: t("screens.adminArea.arrAppDialog.connectAnApp"),
  },
  {
    id: "bringInASetup",
    panel: "requests",
    label: t("screens.adminArea.arrAppsPanel.bringInASetup"),
  },
  { id: "addTitle", panel: "catalogue", label: t("screens.adminArea.cataloguePanel.addATitle") },
  { id: "followAll", panel: "catalogue", label: t("screens.adminArea.cataloguePanel.followAll") },
  {
    id: "searchAllMissing",
    panel: "catalogue",
    label: t("screens.adminArea.cataloguePanel.searchAllMissing"),
  },
  { id: "addIndexer", panel: "indexers", label: t("common.addAnIndexer") },
  {
    id: "testAllIndexers",
    panel: "indexers",
    label: t("screens.adminArea.indexersPanel.testAll"),
  },
  {
    id: "importFromProwlarr",
    panel: "indexers",
    label: t("screens.adminArea.indexersPanel.importFromProwlarr"),
  },
  { id: "addProfile", panel: "profiles", label: t("common.addMediaProfile") },
  { id: "addDownloadClient", panel: "downloads", label: t("common.addADownloadClient") },
  { id: "createWebhook", panel: "webhooks", label: t("common.createWebhook") },
  {
    id: "takeBackup",
    panel: "backups",
    label: t("screens.adminArea.backupsPanel.backUpNow"),
  },
  {
    id: "checkForUpdates",
    panel: "updates",
    label: t("screens.adminArea.requestsPanel.checkNow"),
  },
  {
    id: "makeInvite",
    panel: "linking",
    label: t("screens.adminArea.linkedServersPanel.makeAnInvite"),
  },
] as const satisfies readonly { id: string; panel: AdminPanelId; label: string }[];

type AdminCommandId = (typeof ADMIN_COMMANDS)[number]["id"];

export type { AdminCommandId };

export { ADMIN_COMMANDS };
