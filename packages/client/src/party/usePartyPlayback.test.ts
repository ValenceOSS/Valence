import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { usePartyPlayback } from "@ValenceClient/party/usePartyPlayback";
import { aWatchParty } from "@ValenceClient/testing/aWatchParty";
import { aWatchPartyState } from "@ValenceClient/testing/aWatchPartyState";
import { aPartyMember } from "@ValenceClient/testing/aPartyMember";
import type { WatchPartyState } from "@ValenceClient/party/useWatchParty";
import type { WatchParty } from "@ValenceContracts/schemas/WatchParty";

/**
 * What a client holds of a party, or of none.
 *
 * @param party - The party, or nothing.
 * @returns The state.
 */
const aState = (party: WatchParty | null): WatchPartyState =>
  aWatchPartyState({ party, referenceSeconds: 12, jitterMs: 3 });

/**
 * A party of one kind or the other.
 *
 * @param kind - Watching or listening.
 * @returns The party.
 */
const aParty = (kind: "watch" | "listen"): WatchParty => aWatchParty({ kind });

describe("usePartyPlayback", () => {
  it("hands a player what it follows of a party watching something", () => {
    const { result } = renderHook(() => usePartyPlayback(aState(aParty("watch")), "film-1"));

    expect(result.current).toMatchObject({
      id: "p-1",
      referenceSeconds: 12,
      jitterMs: 3,
      isPlaying: true,
      members: 0,
    });
  });

  it("says whether this client keeps the party's time", () => {
    const keeping = aWatchPartyState({
      party: aWatchParty({ kind: "watch", timekeeperId: "me" }),
      meConnectionId: "me",
    });
    const following = aWatchPartyState({
      party: aWatchParty({ kind: "watch", timekeeperId: "someone-else" }),
      meConnectionId: "me",
    });

    expect(renderHook(() => usePartyPlayback(keeping, "film-1")).result.current?.isTimekeeper).toBe(
      true,
    );
    expect(
      renderHook(() => usePartyPlayback(following, "film-1")).result.current?.isTimekeeper,
    ).toBe(false);
  });

  it("says whether this client is the host of the party", () => {
    const hosting = aWatchPartyState({
      party: aWatchParty({ members: [aPartyMember({ connectionId: "me", role: "host" })] }),
      meConnectionId: "me",
    });
    const guesting = aWatchPartyState({
      party: aWatchParty({
        members: [
          aPartyMember({ connectionId: "someone-else", role: "host" }),
          aPartyMember({ connectionId: "me", role: "coHost" }),
        ],
      }),
      meConnectionId: "me",
    });
    const unnamed = aWatchPartyState({
      party: aWatchParty({ members: [aPartyMember({ connectionId: "me", role: "host" })] }),
      meConnectionId: null,
    });

    expect(renderHook(() => usePartyPlayback(hosting, "film-1")).result.current?.isHost).toBe(true);
    expect(renderHook(() => usePartyPlayback(guesting, "film-1")).result.current?.isHost).toBe(
      false,
    );
    expect(renderHook(() => usePartyPlayback(unnamed, "film-1")).result.current?.isHost).toBe(
      false,
    );
  });

  it("hands nothing for a party listening to music, or none", () => {
    expect(
      renderHook(() => usePartyPlayback(aState(aParty("listen")), "film-1")).result.current,
    ).toBeNull();
    expect(renderHook(() => usePartyPlayback(aState(null), "film-1")).result.current).toBeNull();
    expect(renderHook(() => usePartyPlayback(undefined, "film-1")).result.current).toBeNull();
  });

  it("hands nothing for a party watching another title than the one playing", () => {
    expect(
      renderHook(() => usePartyPlayback(aState(aParty("watch")), "another-episode")).result.current,
    ).toBeNull();
  });

  it("is the same object for as long as nothing in it changes", () => {
    const state = aState(aParty("watch"));
    const { result, rerender } = renderHook(
      (held: WatchPartyState) => usePartyPlayback(held, "film-1"),
      {
        initialProps: state,
      },
    );
    const first = result.current;

    rerender({ ...state });

    expect(result.current).toBe(first);
  });
});
