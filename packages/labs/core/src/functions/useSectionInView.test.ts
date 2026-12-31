import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSectionInView } from "@ValenceLabs/core/functions/useSectionInView";

type Seen = (entries: { isIntersecting: boolean; target: Element }[]) => void;

const watchers: Seen[] = [];

class FakeObserver {
  constructor(seen: Seen) {
    watchers.push(seen);
  }

  /** Watches nothing; the test says what crosses. */
  observe() {
    return undefined;
  }

  /** Stops watching nothing. */
  disconnect() {
    return undefined;
  }
}

afterEach(() => {
  document.body.innerHTML = "";
  watchers.length = 0;
  vi.unstubAllGlobals();
});

/**
 * Puts sections on the page with the given ids.
 *
 * @param ids - The sections' ids, in page order.
 * @returns The sections.
 */
const sectionsOf = (ids: string[]) =>
  ids.map((id) => {
    const section = document.createElement("section");
    section.id = id;
    document.body.append(section);
    return section;
  });

describe("useSectionInView", () => {
  it("starts on the first section and follows the one crossing the band", () => {
    vi.stubGlobal("IntersectionObserver", FakeObserver);
    const [, second] = sectionsOf(["one", "two"]);
    const { result } = renderHook(() => useSectionInView(["one", "two"]));

    expect(result.current).toBe("one");

    act(() => {
      if (second !== undefined) watchers[0]?.([{ isIntersecting: true, target: second }]);
    });

    expect(result.current).toBe("two");
  });

  it("has nothing to say where there are no sections", () => {
    const { result } = renderHook(() => useSectionInView([]));

    expect(result.current).toBeNull();
  });
});
