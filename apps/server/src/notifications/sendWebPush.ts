import type { Message } from "@ValenceI18n/MessageSchema";
import webPush from "web-push";
import type { PushEndpoint } from "@ValenceServer/notifications/NotificationStore";

const { sendNotification, setVapidDetails } = webPush;

type PushPayload = {
  title: string;
  body: string;
  link: string | null;
  said: { title: Message; body: Message };
};

type PushOutcome = "delivered" | "gone" | "failed";

type VapidKeys = {
  publicKey: string;
  privateKey: string;
};

const VAPID_CONTACT = "mailto:valence@localhost";

const GONE_STATUSES = new Set([404, 410]);

const KEPT_FOR_SECONDS = 86_400;

type WebPushSender = (
  endpoint: PushEndpoint,
  payload: string,
  keys: VapidKeys,
) => Promise<{ statusCode: number }>;

/**
 * Wakes one browser, and says whether its subscription is worth keeping. A browser that has cleared
 * its data or a subscription that has expired answers in a way that will never work again, and
 * saying so is what stops the list of endpoints growing forever.
 *
 * The push service keeps a message for a day where the browser is away, not the four weeks it
 * would otherwise, so a machine switched on after a holiday is not handed a month of old news.
 *
 * @param endpoint The browser, as the push service names it.
 * @param payload What the service worker will draw.
 * @param keys The identity the push service checks this server by.
 * @param send How to make the request, so a test need not reach a push service.
 */
const sendWebPush = async (
  endpoint: PushEndpoint,
  payload: PushPayload,
  keys: VapidKeys,
  send?: WebPushSender,
): Promise<PushOutcome> => {
  const call: WebPushSender =
    send ??
    (async (to, body, vapid) => {
      setVapidDetails(VAPID_CONTACT, vapid.publicKey, vapid.privateKey);

      return sendNotification(
        { endpoint: to.endpoint, keys: { p256dh: to.p256dh, auth: to.auth } },
        body,
        { TTL: KEPT_FOR_SECONDS },
      );
    });

  try {
    const { statusCode } = await call(endpoint, JSON.stringify(payload), keys);

    return statusCode >= 200 && statusCode < 300 ? "delivered" : "failed";
  } catch (error) {
    const statusCode =
      error !== null && typeof error === "object" && "statusCode" in error
        ? Number(error.statusCode)
        : 0;

    return GONE_STATUSES.has(statusCode) ? "gone" : "failed";
  }
};

export { sendWebPush };

export type { VapidKeys, WebPushSender };
