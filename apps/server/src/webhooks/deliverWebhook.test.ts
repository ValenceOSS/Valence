import { describe, expect, it, vi } from "vitest";
import { VALENCE_BRAND } from "@ValenceServer/webhooks/VALENCE_BRAND";
import { WEBHOOK_PAYLOAD_VERSION } from "@ValenceContracts/schemas/Webhook";
import { deliverWebhook } from "@ValenceServer/webhooks/deliverWebhook";
import { createPinnedWebhookFetcher } from "@ValenceServer/webhooks/createPinnedWebhookFetcher";
import { t } from "@ValenceI18n/t";
import {
  signWebhookPayload,
  WEBHOOK_SIGNATURE_HEADER,
} from "@ValenceServer/webhooks/signWebhookPayload";
import type { WebhookPayload } from "@ValenceContracts/schemas/Webhook";
import type { WebhookDestination, WebhookFetcher } from "@ValenceServer/webhooks/deliverWebhook";
import type { Mock } from "vitest";

const aPayload: WebhookPayload = {
  version: WEBHOOK_PAYLOAD_VERSION,
  id: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  occurredAt: "2026-08-14T20:00:00.000Z",
  event: "job.failed",
  data: {
    kind: "library.scan",
    label: "Scan for changes",
    jobId: "job-1",
    subject: "library-1",
    subjectName: "Films",
    reason: "no space left",
  },
};

const anArrival: WebhookPayload = {
  ...aPayload,
  event: "media.added",
  data: {
    itemId: "item-1",
    kind: "movie",
    title: "Dune",
    seriesTitle: null,
    seasonNumber: null,
    episodeNumber: null,
    year: 2021,
    posterUrl: "https://image.tmdb.org/t/p/w500/dune.jpg",
    libraryId: "library-1",
    libraryName: "Films",
    overview: null,
    durationSeconds: null,
    genres: [],
    rating: null,
    quality: null,
  },
};

const aTarget: WebhookDestination = {
  brand: VALENCE_BRAND,
  url: "https://example.com/hook",
  preset: "generic",
  secret: "whsec_1",
  custom: null,
  reachesLocalNetwork: false,
};

const answering = (status: number): Mock<WebhookFetcher> =>
  vi.fn<WebhookFetcher>().mockResolvedValue({ ok: status >= 200 && status < 300, status });

const requestMadeBy = (fetchImpl: Mock<WebhookFetcher>) => {
  const call = fetchImpl.mock.calls[0];

  if (call === undefined) {
    throw new Error("No delivery was attempted.");
  }

  return call[1];
};

describe("deliverWebhook", () => {
  it("records the Local network refusal, not a bare fetch failure, for a name that resolves to a private address", async () => {
    const fetcher = createPinnedWebhookFetcher(false, () => Promise.resolve(["192.168.1.20"]));

    const attempt = await deliverWebhook(
      { ...aTarget, url: "https://nas.example.test/hook", reachesLocalNetwork: false },
      aPayload,
      fetcher,
    );

    expect(attempt).toStrictEqual({
      ok: false,
      status: null,
      error: t("error.webhook.valenceWillNotSendToTheLocalNetwork"),
    });
  });

  it("posts the event and reports that it landed", async () => {
    const fetchImpl = answering(204);

    const attempt = await deliverWebhook(aTarget, aPayload, fetchImpl);

    expect(attempt).toStrictEqual({ ok: true, status: 204, error: null });
    expect(fetchImpl).toHaveBeenCalledWith("https://example.com/hook", expect.anything());
  });

  it("signs the exact bytes it sends", async () => {
    const fetchImpl = answering(200);

    await deliverWebhook(aTarget, aPayload, fetchImpl);

    const request = requestMadeBy(fetchImpl);

    expect(request.headers[WEBHOOK_SIGNATURE_HEADER]).toBe(
      signWebhookPayload("whsec_1", request.body),
    );
  });

  it("keeps the status a receiver refused with, so a reader can tell why", async () => {
    const attempt = await deliverWebhook(aTarget, aPayload, answering(500));

    expect(attempt.ok).toBe(false);
    expect(attempt.status).toBe(500);
    expect(attempt.error).toContain("500");
  });

  it("separates nothing answering from something answering badly", async () => {
    const refused = vi.fn<WebhookFetcher>().mockRejectedValue(new Error("connect ECONNREFUSED"));

    const attempt = await deliverWebhook(aTarget, aPayload, refused);

    expect(attempt.status).toBeNull();
    expect(attempt.error).toContain("ECONNREFUSED");
  });

  it("does not throw when the receiver does", async () => {
    const exploding = vi.fn<WebhookFetcher>().mockRejectedValue(new Error("boom"));

    await expect(deliverWebhook(aTarget, aPayload, exploding)).resolves.toMatchObject({
      ok: false,
    });
  });

  it("refuses the metadata address even though the row said to send there", async () => {
    const fetchImpl = answering(200);

    const attempt = await deliverWebhook(
      { ...aTarget, url: "http://169.254.169.254/latest/meta-data/" },
      aPayload,
      fetchImpl,
    );

    expect(attempt.ok).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("gives up rather than holding a worker for ever", async () => {
    const hanging = vi.fn<WebhookFetcher>(
      async (_url, init) =>
        new Promise<{ ok: boolean; status: number }>((_resolve, reject) => {
          init.signal.addEventListener("abort", () => {
            reject(new Error("The operation was aborted due to timeout"));
          });
        }),
    );

    const attempt = await deliverWebhook(aTarget, aPayload, hanging, 10);

    expect(attempt.ok).toBe(false);
    expect(attempt.error).toContain("timeout");
  });

  it("sends what the preset asked for rather than the envelope every time", async () => {
    const fetchImpl = answering(200);

    await deliverWebhook({ ...aTarget, preset: "ntfy" }, aPayload, fetchImpl);

    const request = requestMadeBy(fetchImpl);

    expect(request.headers["content-type"]).toBe("text/plain");
    expect(request.body).toContain("no space left");
  });

  it("attaches the poster for Pushover, which cannot fetch it itself", async () => {
    const fetchImpl = answering(200);
    const fetchPoster = vi.fn().mockResolvedValue({ base64: "AQID", type: "image/jpeg" });

    await deliverWebhook(
      {
        ...aTarget,
        preset: "pushover",
        url: "https://api.pushover.net/1/messages.json?token=a&user=u",
      },
      anArrival,
      fetchImpl,
      undefined,
      fetchPoster,
    );

    expect(fetchPoster).toHaveBeenCalledWith("https://image.tmdb.org/t/p/w500/dune.jpg");
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.pushover.net/1/messages.json",
      expect.anything(),
    );
    expect(JSON.parse(requestMadeBy(fetchImpl).body)).toMatchObject({
      token: "a",
      user: "u",
      attachment_base64: "AQID",
      attachment_type: "image/jpeg",
    });
  });

  it("fetches no poster for a receiver that fetches its own", async () => {
    const fetchPoster = vi.fn().mockResolvedValue(null);

    await deliverWebhook(
      { ...aTarget, preset: "discord" },
      anArrival,
      answering(204),
      undefined,
      fetchPoster,
    );

    expect(fetchPoster).not.toHaveBeenCalled();
  });

  it("sends a Custom webhook with its own method and headers, filled from its template", async () => {
    const fetchImpl = answering(200);

    await deliverWebhook(
      {
        ...aTarget,
        preset: "custom",
        custom: {
          method: "PUT",
          format: "text",
          template: "{{eventLabel}}: {{data.subjectName}}",
          headers: [{ name: "Authorization", value: "Bearer token", isSecret: true }],
          isSigned: true,
        },
      },
      aPayload,
      fetchImpl,
    );

    const request = requestMadeBy(fetchImpl);

    expect(request.method).toBe("PUT");
    expect(request.headers["authorization"]).toBe("Bearer token");
    expect(request.headers["content-type"]).toBe("text/plain; charset=utf-8");
    expect(request.body).toBe("Job failed: Films");
    expect(request.headers[WEBHOOK_SIGNATURE_HEADER]).toBe(
      signWebhookPayload("whsec_1", request.body),
    );
  });

  it("leaves a Custom webhook unsigned where it asks to be, and lets no header stand in for the signature", async () => {
    const fetchImpl = answering(200);

    await deliverWebhook(
      {
        ...aTarget,
        preset: "custom",
        custom: {
          method: "POST",
          format: "json",
          template: '{"title": "{{title}}"}',
          headers: [{ name: "X-Valence-Signature", value: "forged", isSecret: false }],
          isSigned: false,
        },
      },
      aPayload,
      fetchImpl,
    );

    expect(requestMadeBy(fetchImpl).headers[WEBHOOK_SIGNATURE_HEADER]).toBe("forged");

    const signed = answering(200);

    await deliverWebhook(
      {
        ...aTarget,
        preset: "custom",
        custom: {
          method: "POST",
          format: "json",
          template: '{"title": "{{title}}"}',
          headers: [{ name: "X-Valence-Signature", value: "forged", isSecret: false }],
          isSigned: true,
        },
      },
      aPayload,
      signed,
    );

    expect(requestMadeBy(signed).headers[WEBHOOK_SIGNATURE_HEADER]).not.toBe("forged");
  });

  it("records a template it cannot fill as a failed delivery, sending nothing", async () => {
    const fetchImpl = answering(200);

    const attempt = await deliverWebhook(
      {
        ...aTarget,
        preset: "custom",
        custom: { method: "POST", format: "json", template: "{ nope", headers: [], isSigned: true },
      },
      aPayload,
      fetchImpl,
    );

    expect(attempt).toStrictEqual({
      ok: false,
      status: null,
      error: "The message template isn’t valid JSON.",
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("sends other services as it always has, posted and signed", async () => {
    const fetchImpl = answering(200);

    await deliverWebhook({ ...aTarget, preset: "discord" }, aPayload, fetchImpl);

    expect(requestMadeBy(fetchImpl).method).toBe("POST");
    expect(requestMadeBy(fetchImpl).headers[WEBHOOK_SIGNATURE_HEADER]).toBeDefined();
  });
});
