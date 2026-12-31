import { t } from "@ValenceI18n/t";
import type { WebhookPreset } from "@ValenceContracts/schemas/Webhook";

const WEBHOOK_SERVICE_NAMES: Readonly<Record<WebhookPreset, string>> = {
  generic: t("screens.adminArea.webhookFields.generic"),
  discord: t("screens.adminArea.webhookFields.discord"),
  slack: t("screens.adminArea.webhookFields.slack"),
  telegram: t("screens.adminArea.webhookFields.telegram"),
  ntfy: t("screens.adminArea.webhookFields.ntfy"),
  gotify: t("screens.adminArea.webhookFields.gotify"),
  pushover: t("screens.adminArea.webhookFields.pushover"),
  apprise: t("screens.adminArea.webhookFields.apprise"),
  custom: t("screens.adminArea.addLibraryDialog.custom"),
};

export { WEBHOOK_SERVICE_NAMES };
