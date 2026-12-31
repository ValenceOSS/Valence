import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Popover } from "@ValenceLabs/core/components/Popover/Popover";

describe("Popover", () => {
  it("opens from its trigger, named by its title", async () => {
    const onOpenChange = vi.fn();
    render(
      <Popover
        trigger={<Button>Filters</Button>}
        label="Filters"
        title="Filter films"
        onOpenChange={onOpenChange}
      >
        Genres
      </Popover>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Filters" }));
    expect(await screen.findByRole("dialog", { name: "Filter films" })).toHaveTextContent("Genres");
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("is named by its label without a title", async () => {
    render(
      <Popover trigger={<Button>Filters</Button>} label="Filters">
        Genres
      </Popover>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Filters" }));
    expect(await screen.findByRole("dialog", { name: "Filters" })).toBeInTheDocument();
  });
});
