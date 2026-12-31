import { describe, expect, it } from "vitest";
import { aShownRequest } from "@ValenceServer/testing/aShownRequest";
import { aShownRequestItem } from "@ValenceServer/testing/aShownRequestItem";
import { episodesOnTheWay } from "@ValenceServer/requests/catalogue/episodesOnTheWay";
import type { RequestItemState } from "@ValenceContracts/schemas/MediaRequest";

/**
 * An episode of season 1 a request waits for, followed unless the test says otherwise.
 */
const episode = (number: number, state: RequestItemState, isFollowed = true) =>
  aShownRequestItem({ season: 1, episode: number, state, isFollowed });

describe("episodesOnTheWay", () => {
  it("says how far each episode asked for has got", () => {
    expect(
      episodesOnTheWay(
        aShownRequest({
          kind: "series",
          approval: "approved",
          items: [
            episode(1, "wanted"),
            episode(2, "searching"),
            episode(3, "downloading"),
            episode(4, "filing"),
            episode(5, "waiting"),
          ],
        }),
      ),
    ).toEqual([
      { season: 1, episode: 1, state: "requested" },
      { season: 1, episode: 2, state: "requested" },
      { season: 1, episode: 3, state: "downloading" },
      { season: 1, episode: 4, state: "downloading" },
      { season: 1, episode: 5, state: "requested" },
    ]);
  });

  it("says an episode of a request nobody has approved yet is waiting for approval", () => {
    expect(
      episodesOnTheWay(
        aShownRequest({ kind: "series", approval: "awaiting", items: [episode(2, "waiting")] }),
      ),
    ).toEqual([{ season: 1, episode: 2, state: "awaitingApproval" }]);
  });

  it("leaves out what nobody asked for, what is here already and what was given up on", () => {
    expect(
      episodesOnTheWay(
        aShownRequest({
          kind: "series",
          approval: "approved",
          items: [
            episode(1, "waiting", false),
            episode(4, "downloading", false),
            episode(2, "available"),
            episode(3, "failed"),
            aShownRequestItem({ season: null, episode: null, state: "wanted" }),
          ],
        }),
      ),
    ).toEqual([]);
  });

  it("says nothing is on its way from a refused request, a film or no request at all", () => {
    expect(
      episodesOnTheWay(
        aShownRequest({ kind: "series", approval: "refused", items: [episode(1, "wanted")] }),
      ),
    ).toEqual([]);
    expect(
      episodesOnTheWay(aShownRequest({ kind: "film", items: [episode(1, "wanted")] })),
    ).toEqual([]);
    expect(episodesOnTheWay(undefined)).toEqual([]);
  });
});
