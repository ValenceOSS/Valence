import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OnColour } from "@ValenceLabs/core/components/OnColour/OnColour";

describe("OnColour", () => {
  it("draws what it holds", () => {
    render(
      <OnColour>
        <p>Over the colour</p>
      </OnColour>,
    );

    expect(screen.getByText("Over the colour")).toBeInTheDocument();
  });

  it("marks its region as laid over a colour", () => {
    const { container } = render(
      <OnColour>
        <p>Over the colour</p>
      </OnColour>,
    );

    expect(container.firstElementChild).toHaveAttribute("data-on-colour");
  });
});
