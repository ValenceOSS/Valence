import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FieldNote } from "@ValenceUI/FieldNote";

let resized: (() => void) | null = null;
let disconnected = false;

const stubResizeObserver = (): void => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(report: () => void) {
        resized = report;
      }

      observe(): void {
        return undefined;
      }

      unobserve(): void {
        return undefined;
      }

      disconnect(): void {
        disconnected = true;
      }
    },
  );
};

afterEach(() => {
  vi.unstubAllGlobals();
  resized = null;
  disconnected = false;
});

describe("FieldNote", () => {
  it("follows the size of what it says, and stops watching when it goes", () => {
    stubResizeObserver();

    const { unmount } = render(<FieldNote id="note">At least eight characters</FieldNote>);

    act(() => {
      resized?.();
    });

    expect(screen.getByText("At least eight characters")).toBeInTheDocument();

    unmount();

    expect(disconnected).toBe(true);
  });

  it("still says what is wanted where the size cannot be watched", () => {
    vi.stubGlobal("ResizeObserver", undefined);

    render(<FieldNote id="note">At least eight characters</FieldNote>);

    expect(screen.getByText("At least eight characters")).toBeInTheDocument();
  });
});
