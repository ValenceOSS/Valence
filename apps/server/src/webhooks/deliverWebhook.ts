import { addressToSend } from "@ValenceServer/webhooks/addressToSend";
import type { WebhookBrand } from "@ValenceServer/webhooks/WebhookBrand";
import { fetchPosterAttachment } from "@ValenceServer/webhooks/fetchPosterAttachment";
import { formatWebhookBody } from "@ValenceServer/webhooks/formatWebhookBody";
import { isSafeWebhookUrl } from "@ValenceServer/webhooks/isSafeWebhookUrl";
import { createPinnedWebhookFetcher } from "@ValenceServer/webhooks/createPinnedWebhookFetcher";
import {
  signWebhookPayload,
  WEBHOOK_SIGNATURE_HEADER,
} from "@ValenceServer/webhooks/signWebhookPayload";
import { webhookNoticeFor } from "@ValenceServer/webhooks/webhookNoticeFor";
import type { PosterAttachment } from "@ValenceServer/webhooks/fetchPosterAttachment";
import type {
  CustomWebhook,
  WebhookPayload,
  WebhookPreset,
} from "@ValenceContracts/schemas/Webhook";
import { t } from "@ValenceI18n/t";

const WEBHOOK_TIMEOUT_MILLISECONDS = 10_000;

type WebhookFetcher = (
  url: string,
  init: {
    method: string;
    headers: Record<string, string>;
    body: string;
    signal: AbortSignal;
  },
) => Promise<{ ok: boolean; status: number }>;

type WebhookTarget = {
  url: string;
  preset: WebhookPreset;
  secret: string;
  custom: CustomWebhook | null;
  reachesLocalNetwork: boolean;
};

type WebhookDestination = WebhookTarget & { brand: WebhookBrand };

type WebhookAttempt = {
  ok: boolean;
  status: number | null;
  error: string | null;
};

/**
 * Sends one event to one subscriber and reports how it went, without throwing — a subscriber being
 * down is an ordinary thing that has to be recorded and retried rather than an error. Refuses
 * outright to send anywhere the address checks reject, whether as written or as its name resolves,
 * follows no redirect — a redirect is an answer that did not arrive, not a new address to send to —
 * and gives up on anything too slow to answer, so that one unresponsive endpoint cannot hold a worker
 * open. A Custom webhook is sent with its own method and headers, and signed only where it asks to
 * be; a template that cannot be filled is recorded as a failed delivery rather than sent.
 *
 * @param target Where to send it, what to sign it with, and where Valence's mark can be fetched.
 * @param payload The event being delivered.
 * @param fetchImpl How to make the request, so a test need not open a socket.
 * @param timeoutMilliseconds How long to wait for an answer.
 * @param fetchPoster How the poster is fetched for a receiver that takes it attached, as Pushover does.
 */
const deliverWebhook = async (
  target: WebhookDestination,
  payload: WebhookPayload,
  fetchImpl?: WebhookFetcher,
  timeoutMilliseconds: number = WEBHOOK_TIMEOUT_MILLISECONDS,
  fetchPoster: (url: string | null) => Promise<PosterAttachment | null> = fetchPosterAttachment,
): Promise<WebhookAttempt> => {
  if (!isSafeWebhookUrl(target.url)) {
    return { ok: false, status: null, error: t("error.common.valenceWillNotSendDeliveriesTo") };
  }

  const call: WebhookFetcher = fetchImpl ?? createPinnedWebhookFetcher(target.reachesLocalNetwork);

  const poster =
    target.preset === "pushover"
      ? await fetchPoster(webhookNoticeFor(payload, target.brand.name).posterUrl)
      : null;

  const { body, contentType, problem } = formatWebhookBody(target.preset, payload, {
    brand: target.brand,
    address: target.url,
    poster,
    custom: target.custom,
  });

  if (problem !== undefined) {
    return { ok: false, status: null, error: problem };
  }

  const custom = target.preset === "custom" ? target.custom : null;
  const isSigned = custom?.isSigned ?? true;

  try {
    const response = await call(addressToSend(target.preset, target.url), {
      method: custom?.method ?? "POST",
      headers: {
        ...Object.fromEntries(
          (custom?.headers ?? []).map((header) => [header.name.toLowerCase(), header.value]),
        ),
        "content-type": contentType,
        "user-agent": "Valence",
        ...(isSigned
          ? { [WEBHOOK_SIGNATURE_HEADER]: signWebhookPayload(target.secret, body) }
          : {}),
      },
      body,
      signal: AbortSignal.timeout(timeoutMilliseconds),
    });

    return {
      ok: response.ok,
      status: response.status,
      error: response.ok
        ? null
        : t("server.webhooks.deliverWebhook.theReceiverAnsweredStatus", {
            status: response.status.toString(),
          }),
    };
  } catch (error) {
    return {
      ok: false,
      status: null,
      error:
        error instanceof Error
          ? error.message
          : t("server.webhooks.deliverWebhook.theDeliveryCouldNotBeMade"),
    };
  }
};

export { deliverWebhook };

export type { WebhookAttempt, WebhookDestination, WebhookFetcher, WebhookTarget };
