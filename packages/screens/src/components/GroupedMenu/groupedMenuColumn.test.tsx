import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { groupedMenuColumn } from "@ValenceScreens/components/GroupedMenu/groupedMenuColumn";

type Film = { id: string; title: string };

describe("groupedMenuColumn", () => {
  it("gives each row its own menu, and none where it has no choices", async () => {
    const onPlay = vi.fn();

    render(
      <DataTable
        label="Films"
        rows={[
          { id: "heat", title: "Heat" },
          { id: "alien", title: "Alien" },
        ]}
        getRowId={(film: Film) => film.id}
        columns={[
          { accessorKey: "title", header: "Title" },
          groupedMenuColumn<Film>(
            (film) => film.title,
            (film) =>
              film.id === "heat"
                ? [{ items: [{ id: "play", label: "Play", onChoose: onPlay }] }]
                : null,
          ),
        ]}
      />,
    );

    expect(screen.queryByRole("button", { name: /Alien/u })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Heat/u }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Play" }));
    expect(onPlay).toHaveBeenCalledOnce();
  });
});
