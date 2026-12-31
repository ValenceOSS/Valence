import { renderHook } from "@testing-library/react-native";
import { useScrollMemory } from "@ValenceMobile/components/TheAccount/useScrollMemory";

describe("useScrollMemory", () => {
  it("opens a page further in at its top, moving the screen up by however far it was scrolled", async () => {
    const { result } = await renderHook(() => useScrollMemory());

    result.current.onScrolledTo(300);

    expect(result.current.leave("profiles", "profile:sam", true)).toEqual({ at: 0, moves: -300 });
  });

  it("finds a page gone back to where it was left", async () => {
    const { result } = await renderHook(() => useScrollMemory());

    result.current.onScrolledTo(300);
    result.current.leave("profiles", "profile:sam", true);
    result.current.onScrolledTo(40);

    expect(result.current.leave("profile:sam", "profiles", false)).toEqual({ at: 300, moves: 260 });
  });

  it("starts a page gone back to that was never left at its top", async () => {
    const { result } = await renderHook(() => useScrollMemory());

    result.current.onScrolledTo(120);

    expect(result.current.leave("profile:sam", "profiles", false)).toEqual({ at: 0, moves: -120 });
  });

  it("opens a page afresh at its top, wherever it was left before", async () => {
    const { result } = await renderHook(() => useScrollMemory());

    result.current.onScrolledTo(300);
    result.current.leave("profiles", "profile:sam", true);
    result.current.onScrolledTo(80);
    result.current.leave("profile:sam", "profiles", false);
    result.current.onScrolledTo(300);

    expect(result.current.leave("profiles", "profile:sam", true)).toEqual({ at: 0, moves: -300 });
  });

  it("remembers through a redraw", async () => {
    const { result, rerender } = await renderHook(() => useScrollMemory());

    result.current.onScrolledTo(500);
    result.current.leave("profiles", "profile:sam", true);
    await rerender({});
    result.current.onScrolledTo(0);

    expect(result.current.leave("profile:sam", "profiles", false)).toEqual({ at: 500, moves: 500 });
  });

  it("says how far down a page was left, and the top of one never shown", async () => {
    const { result } = await renderHook(() => useScrollMemory());

    result.current.onScrolledTo(240);
    result.current.leave("account", "playback", true);

    expect(result.current.keptAt("account")).toBe(240);
    expect(result.current.keptAt("history")).toBe(0);
  });
});
