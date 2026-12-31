import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Callout } from "@ValenceUI/Callout";

describe("Callout", () => {
  it("announces a warning, because somebody has to hear about it now", () => {
    render(<Callout title="Not enough room" tone="warning" />);

    expect(screen.getByRole("alert")).toHaveTextContent("Not enough room");
  });

  it("says nothing to assistive technology when it is only context", () => {
    render(<Callout title="Kept beside the film" />);

    expect(screen.queryByRole("alert")).toBeNull();
  });
});
