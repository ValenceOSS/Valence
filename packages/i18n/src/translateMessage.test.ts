import { describe, expect, it } from "vitest";
import { toMessage } from "@ValenceI18n/toMessage";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";

describe("translateMessage", () => {
  it("translates a known key in this app’s own words", () => {
    expect(
      translateMessage({
        code: "error.common.nobodyIsSignedIn",
        message: "Stale words",
        values: {},
      }),
    ).toBe("You’re not signed in.");
  });

  it("shows the server’s English for a key this app does not know", () => {
    expect(
      translateMessage({ code: "from.a.newer.server", message: "Something new", values: {} }),
    ).toBe("Something new");
  });

  it("shows words that came from elsewhere as they came", () => {
    expect(translateMessage(verbatimMessage("disk full"))).toBe("disk full");
  });

  it("translates what was said inside it as well", () => {
    expect(
      translateMessage(
        toMessage("requests.downloads.clientSaid", {
          name: "NZBGet",
          said: toMessage("common.noReasonGiven"),
        }),
      ),
    ).toBe("NZBGet said: no reason given");
  });

  it("picks the form for however many were counted", () => {
    expect(translateMessage(toMessage("common.count.episodes", { count: 1 }))).toBe("1 episode");
    expect(translateMessage(toMessage("common.count.episodes", { count: 3 }))).toBe("3 episodes");
  });
});
