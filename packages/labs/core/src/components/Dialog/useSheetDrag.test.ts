import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSheetDrag } from "@ValenceLabs/core/components/Dialog/useSheetDrag";

const pointer = (clientY: number, timeStamp: number) => ({
  clientY,
  timeStamp,
  pointerId: 1,
  currentTarget: { setPointerCapture: vi.fn() },
});

const settles = vi.fn();

const sheet = () => {
  const panel = document.createElement("div");

  panel.animate = settles;

  return { current: panel };
};

beforeEach(() => {
  settles.mockClear();
});

describe("useSheetDrag", () => {
  it("lowers the sheet on a press that never moved", () => {
    const onLower = vi.fn();
    const { result } = renderHook(() => useSheetDrag(sheet(), onLower, false));

    result.current.onPointerDown(pointer(10, 0));
    result.current.onPointerUp(pointer(10, 50));

    expect(onLower).toHaveBeenCalledOnce();
  });

  it("follows the pointer down and lowers the sheet once pulled far enough", () => {
    const panel = sheet();
    const onLower = vi.fn();
    const { result } = renderHook(() => useSheetDrag(panel, onLower, false));

    result.current.onPointerDown(pointer(0, 0));
    result.current.onPointerMove(pointer(200, 400));

    expect(panel.current.style.getPropertyValue("--pull")).toBe("200px");

    result.current.onPointerUp(pointer(200, 400));

    expect(onLower).toHaveBeenCalledOnce();
  });

  it("settles the sheet back when let go after a short, slow pull", () => {
    const panel = sheet();
    const onLower = vi.fn();
    const { result } = renderHook(() => useSheetDrag(panel, onLower, false));

    result.current.onPointerDown(pointer(0, 0));
    result.current.onPointerMove(pointer(60, 1000));
    result.current.onPointerUp(pointer(60, 1000));

    expect(onLower).not.toHaveBeenCalled();
    expect(panel.current.style.getPropertyValue("--pull")).toBe("");
    expect(settles).toHaveBeenCalledOnce();
  });

  it("never pulls the sheet upward", () => {
    const panel = sheet();
    const { result } = renderHook(() => useSheetDrag(panel, vi.fn(), false));

    result.current.onPointerDown(pointer(100, 0));
    result.current.onPointerMove(pointer(20, 100));

    expect(panel.current.style.getPropertyValue("--pull")).toBe("");
  });

  it("stays where it is when motion is reduced, and still lowers on a tap", () => {
    const panel = sheet();
    const onLower = vi.fn();
    const { result } = renderHook(() => useSheetDrag(panel, onLower, true));

    result.current.onPointerDown(pointer(0, 0));
    result.current.onPointerMove(pointer(80, 100));

    expect(panel.current.style.getPropertyValue("--pull")).toBe("");

    result.current.onPointerUp(pointer(80, 100));

    expect(onLower).toHaveBeenCalledOnce();
  });
});
