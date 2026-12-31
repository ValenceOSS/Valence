import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RadioGroup } from "@ValenceLabs/core/components/RadioGroup/RadioGroup";
import { Radio } from "@ValenceLabs/core/components/Radio/Radio";

describe("Radio", () => {
  it("draws its choice as a row, a tile or a swatch", () => {
    const { rerender } = render(
      <RadioGroup label="Quality" look="rows">
        <Radio
          value="4k"
          label="4K"
          description="Sharpest"
          aside="Uses most data"
          picture={<span>P</span>}
        />
        <Radio value="hd" label="HD" />
      </RadioGroup>,
    );
    expect(screen.getByRole("radio", { name: /4K/u })).toHaveAccessibleDescription("Sharpest");
    rerender(
      <RadioGroup label="Quality" look="tiles">
        <Radio value="4k" label="4K" aside="Uses most data" />
      </RadioGroup>,
    );
    expect(screen.getByText("Uses most data")).toBeInTheDocument();
    rerender(
      <RadioGroup label="Colour" look="swatches">
        <Radio value="#ff0000" label="Red" />
        <Radio value="blue" label="Blue" colour="#0000ff" />
      </RadioGroup>,
    );
    expect(screen.getByRole("radio", { name: "Blue" })).toHaveStyle({ backgroundColor: "#0000ff" });
  });

  it("draws a card as a picture over its name, the name read out once", () => {
    render(
      <RadioGroup label="Filter" look="cards" value="noir">
        <Radio value="noir" label="Noir" picture={<img alt="" src="/face.png" />} />
        <Radio value="warm" label="Warm" picture={<img alt="" src="/face.png" />} />
      </RadioGroup>,
    );
    expect(screen.getByRole("radio", { name: "Noir" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Warm" })).not.toBeChecked();
    expect(screen.getByText("Warm")).toHaveAttribute("aria-hidden", "true");
  });
});
