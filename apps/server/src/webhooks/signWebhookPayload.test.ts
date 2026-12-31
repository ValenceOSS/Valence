import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  signWebhookPayload,
  WEBHOOK_SIGNATURE_PREFIX,
} from "@ValenceServer/webhooks/signWebhookPayload";

const aBody = JSON.stringify({ event: "job.failed" });

describe("signWebhookPayload", () => {
  it("produces what a receiver computing the same digest would", () => {
    const expected = createHmac("sha256", "whsec_1").update(aBody).digest("hex");

    expect(signWebhookPayload("whsec_1", aBody)).toBe(`${WEBHOOK_SIGNATURE_PREFIX}${expected}`);
  });
});
