import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import { z } from "zod";
import { sendToLinking } from "@ValenceClient/admin/sendToLinking";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("sendToLinking", () => {
  it("sends under the linked servers routes, and reads the answer with the schema", async () => {
    const asked = aServerAnswering({ name: "Anime" });

    expect(await sendToLinking("/identity", "PATCH", z.object({ name: z.string() }), {})).toEqual({
      value: { name: "Anime" },
      refusal: null,
    });
    expect(asked.mock.calls[0]?.[0]).toBe("/api/linked-servers/identity");
  });

  it("reads nothing where the server answered nothing", async () => {
    aServerAnswering(null, 204);

    expect(await sendToLinking("/x", "DELETE", z.null())).toEqual({ value: null, refusal: null });
  });
});
