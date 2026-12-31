import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusMark } from "@ValenceUI/StatusMark";

describe("StatusMark", () => {
  it("is hidden from assistive technology unless it is given a label", () => {
    const { container } = render(<StatusMark state="idle" />);

    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("reads out its label where it has one", () => {
    render(<StatusMark state="loading" label="Loading" />);

    expect(screen.getByRole("img", { name: "Loading" })).toBeInTheDocument();
  });

  it("turns from gold to orange to green as progress is made", () => {
    const { container, rerender } = render(<StatusMark state="progress" progress={0.1} />);

    expect(container.querySelector("svg")).toHaveClass("text-highlight");

    rerender(<StatusMark state="progress" progress={0.5} />);
    expect(container.querySelector("svg")).toHaveClass("text-busy");

    rerender(<StatusMark state="progress" progress={2} />);
    expect(container.querySelector("svg")).toHaveClass("text-success");
  });
});
