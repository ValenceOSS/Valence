import { WebhookPayloadSchema } from "@ValenceContracts/schemas/Webhook";
import type { WebhookBrand } from "@ValenceServer/webhooks/WebhookBrand";
import { deliverWebhook } from "@ValenceServer/webhooks/deliverWebhook";
import type { WebhookFetcher } from "@ValenceServer/webhooks/deliverWebhook";
import type { WebhookStore } from "@ValenceServer/webhooks/WebhookStore";
import { t } from "@ValenceI18n/t";

type RunWebhookDeliveryOptions = {
  subscriptions: WebhookStore;
  subscriptionId: string;
  payload: string;
  brand: WebhookBrand;
  fetchImpl?: WebhookFetcher;
};

/**
 * Carries out one queued delivery, and reports whether it is worth retrying.
 *
 * @param subscriptions Where subscriptions are kept.
 * @param subscriptionId Who this delivery is for.
 * @param payload The envelope as it was queued.
 * @param brand How the server signs its messages: its name, its icon and its accent.
 * @param fetchImpl How to make the request, so a test need not open a socket.
 */
const runWebhookDelivery = async ({
  subscriptions,
  subscriptionId,
  payload,
  brand,
  fetchImpl,
}: RunWebhookDeliveryOptions): Promise<boolean> => {
  const target = await subscriptions.readTarget(subscriptionId);

  if (target === null) {
    return true;
  }

  const read = WebhookPayloadSchema.safeParse(JSON.parse(payload));

  if (!read.success) {
    await subscriptions.recordAttempt(subscriptionId, {
      ok: false,
      status: null,
      error: t("server.webhooks.theQueuedEventCouldNotBe"),
    });

    return true;
  }

  const attempt = await deliverWebhook({ ...target, brand }, read.data, fetchImpl);

  await subscriptions.recordAttempt(subscriptionId, attempt);
  await subscriptions.recordDelivery(
    { subscriptionId, eventId: read.data.id, event: read.data.event, body: payload },
    attempt,
  );

  return attempt.ok;
};

export { runWebhookDelivery };
