import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useHeldWhileClosing } from "@ValenceLabs/core/components/Dialog/useHeldWhileClosing";

describe("useHeldWhileClosing", () => {
  it("follows the content while the dialog is open", () => {
    const { result, rerender } = renderHook(
      ({ content, open }) => useHeldWhileClosing(content, open),
      { initialProps: { content: "first", open: true } },
    );

    rerender({ content: "second", open: true });

    expect(result.current).toBe("second");
  });

  it("keeps what was last shown once the dialog closes, even as the content is cleared", () => {
    const initialProps: { content: string | null; open: boolean } = {
      content: "the request",
      open: true,
    };

    const { result, rerender } = renderHook(
      ({ content, open }) => useHeldWhileClosing(content, open),
      { initialProps },
    );

    rerender({ content: null, open: false });

    expect(result.current).toBe("the request");
  });

  it("shows the new content when the dialog opens again", () => {
    const { result, rerender } = renderHook(
      ({ content, open }) => useHeldWhileClosing(content, open),
      { initialProps: { content: "first", open: true } },
    );

    rerender({ content: "first", open: false });
    rerender({ content: "another", open: true });

    expect(result.current).toBe("another");
  });
});
