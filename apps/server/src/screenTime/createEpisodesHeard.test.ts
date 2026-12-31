import { describe, expect, it } from "vitest";
import { createEpisodesHeard } from "@ValenceServer/screenTime/createEpisodesHeard";

describe("createEpisodesHeard", () => {
  it("says which episode a profile is listening to while its player keeps saying so", () => {
    let at = 0;
    const episodes = createEpisodesHeard(() => at);

    episodes.heard("kid", "episode-1");
    at = 20_000;

    expect(episodes.of("kid")).toBe("episode-1");
    expect(episodes.of("parent")).toBeNull();
  });

  it("takes an episode not heard of for a while to have stopped", () => {
    let at = 0;
    const episodes = createEpisodesHeard(() => at);

    episodes.heard("kid", "episode-1");
    at = 26_000;

    expect(episodes.of("kid")).toBeNull();
  });
});
