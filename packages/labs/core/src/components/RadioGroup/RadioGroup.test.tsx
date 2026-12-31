import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Radio } from "@ValenceLabs/core/components/Radio/Radio";
import { RadioGroup } from "@ValenceLabs/core/components/RadioGroup/RadioGroup";

describe("RadioGroup", () => {
  it("chooses one of its radios", async () => {
    const onValueChange = vi.fn();
    render(
      <RadioGroup label="Quality" defaultValue="auto" onValueChange={onValueChange}>
        <Radio value="auto" label="Automatic" />
        <Radio value="4k" label="4K" />
      </RadioGroup>,
    );
    expect(screen.getByRole("radiogroup", { name: "Quality" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Automatic" })).toBeChecked();
    await userEvent.click(screen.getByRole("radio", { name: "4K" }));
    expect(onValueChange).toHaveBeenCalledWith("4k");
  });
});
