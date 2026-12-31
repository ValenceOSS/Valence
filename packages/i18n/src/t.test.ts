import { describe, expect, it } from "vitest";
import { t } from "@ValenceI18n/t";

describe("t", () => {
  it("translates a key", () => {
    expect(t("error.common.nobodyIsSignedIn")).toBe("You’re not signed in.");
  });

  it("fills each gap from what it is given", () => {
    expect(t("requests.downloads.clientSaid", { name: "qBittorrent", said: "disk full" })).toBe(
      "qBittorrent said: disk full",
    );
  });

  it("leaves a gap with nothing given for it as written, so it shows rather than vanishes", () => {
    expect(t("requests.downloads.clientSaid", { name: "qBittorrent" })).toBe(
      "qBittorrent said: {said}",
    );
  });

  it("uses the form for however many there are, with the number grouped", () => {
    expect(t("common.count.episodes", { count: 1 })).toBe("1 episode");
    expect(t("common.count.episodes", { count: 1200 })).toBe("1,200 episodes");
    expect(t("common.count.episodes", { count: 0 })).toBe("0 episodes");
  });

  it("keeps the full stop after a gap, unless what fills it already ends a sentence", () => {
    expect(t("common.addedName", { name: "Dune" })).toBe("Added Dune.");
    expect(t("common.addedName", { name: "Who?" })).toBe("Added Who?");
  });
});
