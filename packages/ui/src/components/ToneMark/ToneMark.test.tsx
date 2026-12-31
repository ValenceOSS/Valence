import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ToneMark } from "@ValenceUI/ToneMark";

describe("ToneMark", () => {
  it("is read out as what it stands for", () => {
    render(<ToneMark tone="success" label="Available" />);

    expect(screen.getByRole("img", { name: "Available" })).toBeInTheDocument();
  });

  it("is left unread where its words are beside it", () => {
    const { container } = render(<ToneMark tone="success" />);

    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
