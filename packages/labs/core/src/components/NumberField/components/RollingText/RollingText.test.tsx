import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RollingText } from "@ValenceLabs/core/components/NumberField/components/RollingText/RollingText";

describe("RollingText", () => {
  it("rolls up to a larger number and down to a smaller one", () => {
    const { container, rerender } = render(<RollingText text="2" value={2} />);
    const roll = () => container.querySelector(".v-roll");
    expect(roll()).toHaveAttribute("aria-hidden", "true");
    rerender(<RollingText text="3" value={3} />);
    expect(roll()).toHaveAttribute("data-way", "up");
    rerender(<RollingText text="1" value={1} />);
    expect(roll()).toHaveAttribute("data-way", "down");
  });
});
