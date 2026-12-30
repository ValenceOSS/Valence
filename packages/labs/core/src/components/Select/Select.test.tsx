import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";

describe("Select", () => {
  it("chooses one of its items", async () => {
    const onValueChange = vi.fn();
    render(
      <Select aria-label="Quality" defaultValue="auto" onValueChange={onValueChange}>
        <SelectItem value="auto">Automatic</SelectItem>
        <SelectItem value="4k">4K</SelectItem>
      </Select>,
    );
    await userEvent.click(screen.getByRole("combobox", { name: "Quality" }));
    await userEvent.click(await screen.findByRole("option", { name: "4K" }));
    expect(onValueChange).toHaveBeenCalledWith("4k", expect.anything());
  });

  it("takes several choices and lists them together", async () => {
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <Select
        multiple
        aria-label="Genres"
        placeholder="Any genre"
        defaultValue={["drama"]}
        onValueChange={onValueChange}
        onOpenChange={onOpenChange}
      >
        <SelectItem value="drama">Drama</SelectItem>
        <SelectItem value="crime">Crime</SelectItem>
      </Select>,
    );
    expect(screen.getByRole("combobox", { name: "Genres" })).toHaveTextContent("Drama");
    await userEvent.click(screen.getByRole("combobox", { name: "Genres" }));
    await userEvent.click(await screen.findByRole("option", { name: "Crime" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["drama", "crime"], expect.anything());
    await userEvent.click(await screen.findByRole("option", { name: "Drama" }));
    await userEvent.click(await screen.findByRole("option", { name: "Crime" }));
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalled();
    expect(screen.getByRole("combobox", { name: "Genres" })).toHaveTextContent("Any genre");
  });

  it("stays shut while only read, and opens when told to", async () => {
    const { rerender } = render(
      <Select aria-label="Quality" readOnly>
        <SelectItem value="auto">Automatic</SelectItem>
      </Select>,
    );
    await userEvent.click(screen.getByRole("combobox", { name: "Quality" }));
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    rerender(
      <Select aria-label="Quality" open>
        <SelectItem value="auto">Automatic</SelectItem>
      </Select>,
    );
    expect(await screen.findByRole("option", { name: "Automatic" })).toBeInTheDocument();
    screen.getByRole("combobox", { name: "Quality" }).focus();
    await userEvent.keyboard("{ArrowDown}");
  });
});
