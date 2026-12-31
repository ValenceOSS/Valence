import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { MouseEvent } from "react";
import { isPlainClick } from "@ValenceLabs/core/components/Link/isPlainClick";

const clicks = (init: MouseEventInit, prevent = false) => {
  const seen: boolean[] = [];
  render(
    <a
      href="#here"
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        if (prevent) e.preventDefault();
        seen.push(isPlainClick(e));
      }}
    >
      Here
    </a>,
  );
  fireEvent.click(screen.getByText("Here"), init);
  return seen[0];
};

describe("isPlainClick", () => {
  it("is a plain left click", () => {
    expect(clicks({ button: 0 })).toBe(true);
  });

  it("is not a click asking for a new tab", () => {
    expect(clicks({ button: 0, metaKey: true })).toBe(false);
  });

  it("is not a click asking for a new window", () => {
    expect(clicks({ button: 0, shiftKey: true })).toBe(false);
  });

  it("is not a click something else already handled", () => {
    expect(clicks({ button: 0 }, true)).toBe(false);
  });
});
