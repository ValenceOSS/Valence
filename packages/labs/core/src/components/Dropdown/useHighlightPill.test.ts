import { renderHook, waitFor } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { useHighlightPill } from "@ValenceLabs/core/components/Dropdown/useHighlightPill";

describe("useHighlightPill", () => {
  it("slides the pill under the highlighted item", async () => {
    const popup = document.createElement("div");
    popup.className = "dd-popup";
    const item = document.createElement("div");
    item.dataset["tone"] = "error";
    popup.append(item);
    document.body.append(popup);
    const pill = createRef<HTMLElement>();
    pill.current = document.createElement("span");
    renderHook(() => useHighlightPill(popup, pill));
    item.setAttribute("data-highlighted", "");
    await waitFor(() => expect(pill.current).toHaveAttribute("data-on"));
    expect(pill.current?.dataset["tone"]).toBe("error");
    popup.remove();
  });

  it("leaves an item that lights itself alone", async () => {
    const popup = document.createElement("div");
    popup.className = "dd-popup";
    const item = document.createElement("div");
    item.setAttribute("data-own-highlight", "");
    popup.append(item);
    document.body.append(popup);
    const pill = createRef<HTMLElement>();
    pill.current = document.createElement("span");
    renderHook(() => useHighlightPill(popup, pill));
    item.setAttribute("data-highlighted", "");
    await new Promise((done) => {
      setTimeout(done, 20);
    });
    expect(pill.current).not.toHaveAttribute("data-on");
    popup.remove();
  });
});
