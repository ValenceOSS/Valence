import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ColourPicker } from "@ValenceUI/ColourPicker";

describe("ColourPicker", () => {
  it("shows the colour its field starts on where it is given none, rather than nothing", () => {
    const { container } = render(<ColourPicker label="Colour" value="" onChange={vi.fn()} />);

    expect(screen.getByRole("textbox", { name: "Colour: hex code" })).toHaveValue("#ff0000");
    expect(container.querySelector("[aria-hidden].size-8")).toHaveStyle({
      backgroundColor: "#ff0000",
    });
  });
});
