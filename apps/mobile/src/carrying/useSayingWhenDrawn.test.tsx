import { renderHook } from "@testing-library/react-native";
import { WAITS_FOR_DRAWING } from "@ValenceMobile/carrying/WAITS_FOR_DRAWING";
import { useSayingWhenDrawn } from "@ValenceMobile/carrying/useSayingWhenDrawn";
import type { ReactNode } from "react";

/**
 * Draws what it is given inside a carried thing that waits for its pictures.
 *
 * @param waiting - What the carried thing is waiting on.
 * @returns The wrapper.
 */
const insideACarriedThing =
  (waiting: { waitFor: () => () => void }) =>
  ({ children }: { children: ReactNode }) => (
    <WAITS_FOR_DRAWING.Provider value={waiting}>{children}</WAITS_FOR_DRAWING.Provider>
  );

describe("useSayingWhenDrawn", () => {
  it("is not part of a carried thing outside one, and saying it is drawn does nothing", async () => {
    const { result } = await renderHook(() => useSayingWhenDrawn("poster.jpg"));

    expect(result.current.isCarried).toBe(false);
    expect(() => {
      result.current.drawn();
    }).not.toThrow();
  });

  it("holds a carried thing back until its picture is drawn, and says so once", async () => {
    const done = jest.fn();
    const waiting = { waitFor: jest.fn(() => done) };
    const { result } = await renderHook(() => useSayingWhenDrawn("poster.jpg"), {
      wrapper: insideACarriedThing(waiting),
    });

    expect(result.current.isCarried).toBe(true);
    expect(waiting.waitFor).toHaveBeenCalledTimes(1);
    expect(done).not.toHaveBeenCalled();

    result.current.drawn();
    result.current.drawn();

    expect(done).toHaveBeenCalledTimes(1);
  });

  it("stops holding it back where the picture goes before it is drawn", async () => {
    const done = jest.fn();
    const { unmount } = await renderHook(() => useSayingWhenDrawn("poster.jpg"), {
      wrapper: insideACarriedThing({ waitFor: () => done }),
    });

    await unmount();

    expect(done).toHaveBeenCalledTimes(1);
  });

  it("holds nothing back while there is no picture to wait for", async () => {
    const waiting = { waitFor: jest.fn(() => jest.fn()) };
    const { result } = await renderHook(() => useSayingWhenDrawn(null), {
      wrapper: insideACarriedThing(waiting),
    });

    expect(result.current.isCarried).toBe(true);
    expect(waiting.waitFor).not.toHaveBeenCalled();
  });

  it("waits again for a different picture, no longer for the one before", async () => {
    const before = jest.fn();
    const after = jest.fn();
    const waiting = { waitFor: jest.fn().mockReturnValueOnce(before).mockReturnValueOnce(after) };
    const { result, rerender } = await renderHook(
      ({ what }: { what: string }) => useSayingWhenDrawn(what),
      { initialProps: { what: "poster.jpg" }, wrapper: insideACarriedThing(waiting) },
    );

    await rerender({ what: "backdrop.jpg" });

    expect(before).toHaveBeenCalledTimes(1);
    expect(waiting.waitFor).toHaveBeenCalledTimes(2);

    result.current.drawn();

    expect(after).toHaveBeenCalledTimes(1);
  });
});
