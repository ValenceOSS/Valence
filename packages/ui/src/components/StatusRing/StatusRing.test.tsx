import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusRing } from "@ValenceUI/StatusRing";

const markIn = (container: HTMLElement): HTMLElement | null =>
  container.querySelector("[data-status]");

describe("StatusRing", () => {
  it("runs an arc round the ring while working with no idea how far along it is", () => {
    const { container } = render(<StatusRing status="running" />);

    expect(markIn(container)).toHaveAttribute("data-unknown");
  });

  it("fills the ring as far as it has got where that is known", () => {
    const { container } = render(<StatusRing status="running" progress={0.5} />);

    expect(markIn(container)).not.toHaveAttribute("data-unknown");
  });
});
