import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Checkbox } from "@ValenceLabs/core/components/Checkbox/Checkbox";
import { CheckboxGroup } from "@ValenceLabs/core/components/CheckboxGroup/CheckboxGroup";

describe("CheckboxGroup", () => {
  it("chooses several of a set", async () => {
    const onValueChange = vi.fn();
    render(
      <CheckboxGroup label="Libraries" defaultValue={["films"]} onValueChange={onValueChange}>
        <Checkbox name="films" value="films" label="Films" />
        <Checkbox name="shows" value="shows" label="Shows" />
      </CheckboxGroup>,
    );
    expect(screen.getByRole("group", { name: "Libraries" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("checkbox", { name: "Shows" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["films", "shows"], expect.anything());
  });

  it("ticks every box from the parent", async () => {
    render(
      <CheckboxGroup label="Libraries" allValues={["films", "shows"]}>
        <Checkbox parent label="All libraries" />
        <Checkbox name="films" value="films" label="Films" />
        <Checkbox name="shows" value="shows" label="Shows" />
      </CheckboxGroup>,
    );
    await userEvent.click(screen.getByRole("checkbox", { name: "All libraries" }));
    expect(screen.getByRole("checkbox", { name: "Films" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Shows" })).toBeChecked();
  });
});
