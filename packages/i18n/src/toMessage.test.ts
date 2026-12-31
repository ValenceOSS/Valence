import { describe, expect, it } from "vitest";
import { toMessage } from "@ValenceI18n/toMessage";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";

describe("toMessage", () => {
  it("holds the key, the English and the values", () => {
    expect(
      toMessage("requests.downloads.clientAnsweredStatus", { name: "NZBGet", status: 500 }),
    ).toEqual({
      code: "requests.downloads.clientAnsweredStatus",
      message: "NZBGet returned 500",
      values: { name: "NZBGet", status: 500 },
    });
  });

  it("writes a message inside it into the English by its own words", () => {
    const message = toMessage("requests.downloads.clientSaid", {
      name: "SABnzbd",
      said: verbatimMessage("out of space"),
    });

    expect(message.message).toBe("SABnzbd said: out of space");
    expect(message.values["said"]).toEqual({ code: null, message: "out of space", values: {} });
  });

  it("uses the form for a count among the values", () => {
    expect(toMessage("common.count.episodes", { count: 2 })).toEqual({
      code: "common.count.episodes",
      message: "2 episodes",
      values: { count: 2 },
    });
  });
});
