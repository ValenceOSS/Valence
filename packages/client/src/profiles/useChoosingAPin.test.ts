import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useChoosingAPin } from "@ValenceClient/profiles/useChoosingAPin";

describe("useChoosingAPin", () => {
  it("starts empty, on the first time, with nothing missed", () => {
    const { result } = renderHook(() => useChoosingAPin());

    expect(result.current.typed).toBe("");
    expect(result.current.isAgain).toBe(false);
    expect(result.current.isMismatched).toBe(false);
    expect(result.current.misses).toBe(0);
  });

  it("keeps the digits as they are typed", () => {
    const { result } = renderHook(() => useChoosingAPin());

    act(() => {
      result.current.type("12");
    });

    expect(result.current.typed).toBe("12");
  });

  it("asks for the PIN again once it is typed in full, empty", () => {
    const { result } = renderHook(() => useChoosingAPin());
    let chosen: string | null = "";

    act(() => {
      result.current.type("1234");
    });
    act(() => {
      chosen = result.current.full("1234");
    });

    expect(chosen).toBeNull();
    expect(result.current.isAgain).toBe(true);
    expect(result.current.typed).toBe("");
  });

  it("chooses the PIN once both match, leaving its digits showing", () => {
    const { result } = renderHook(() => useChoosingAPin());
    let chosen: string | null = null;

    act(() => {
      result.current.full("1234");
    });
    act(() => {
      result.current.type("1234");
    });
    act(() => {
      chosen = result.current.full("1234");
    });

    expect(chosen).toBe("1234");
    expect(result.current.typed).toBe("1234");
  });

  it("forgets both where they do not match, says so and counts the miss", () => {
    const { result } = renderHook(() => useChoosingAPin());
    let chosen: string | null = "";

    act(() => {
      result.current.full("1234");
    });
    act(() => {
      chosen = result.current.full("4321");
    });

    expect(chosen).toBeNull();
    expect(result.current.isAgain).toBe(false);
    expect(result.current.isMismatched).toBe(true);
    expect(result.current.misses).toBe(1);
    expect(result.current.typed).toBe("");
  });

  it("stops saying they did not match at the next digit, but not at an emptying", () => {
    const { result } = renderHook(() => useChoosingAPin());

    act(() => {
      result.current.full("1234");
    });
    act(() => {
      result.current.full("4321");
    });
    act(() => {
      result.current.type("");
    });

    expect(result.current.isMismatched).toBe(true);

    act(() => {
      result.current.type("5");
    });

    expect(result.current.isMismatched).toBe(false);
  });

  it("starts again on the first time, still counting the misses", () => {
    const { result } = renderHook(() => useChoosingAPin());

    act(() => {
      result.current.full("1234");
    });
    act(() => {
      result.current.full("4321");
    });
    act(() => {
      result.current.full("5678");
    });
    act(() => {
      result.current.reset();
    });

    expect(result.current.isAgain).toBe(false);
    expect(result.current.isMismatched).toBe(false);
    expect(result.current.typed).toBe("");
    expect(result.current.misses).toBe(1);
  });

  it("starts afresh with no misses counted", () => {
    const { result } = renderHook(() => useChoosingAPin());

    act(() => {
      result.current.full("1234");
    });
    act(() => {
      result.current.full("4321");
    });
    act(() => {
      result.current.type("9");
    });
    act(() => {
      result.current.startAfresh();
    });

    expect(result.current.isAgain).toBe(false);
    expect(result.current.isMismatched).toBe(false);
    expect(result.current.typed).toBe("");
    expect(result.current.misses).toBe(0);
  });
});
