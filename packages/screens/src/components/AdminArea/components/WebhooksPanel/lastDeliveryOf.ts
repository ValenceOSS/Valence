import { t } from "@ValenceI18n/t";
import type { WebhookSubscription } from "@ValenceContracts/schemas/Webhook";

/**
 * How a webhook's last delivery went, as a badge.
 *
 * @param webhook - The webhook.
 * @returns The badge's tone and word.
 */
const lastDeliveryOf = (
  webhook: WebhookSubscription,
): { tone: "success" | "danger" | "quiet"; label: string } =>
  webhook.lastAttemptAt === null
    ? { tone: "quiet", label: t("common.neverUsed") }
    : webhook.lastError === null
      ? { tone: "success", label: t("screens.webhooksPanel.deliveryHistory.delivered") }
      : { tone: "danger", label: t("requests.indexers.indexerService.failing") };

export { lastDeliveryOf };
