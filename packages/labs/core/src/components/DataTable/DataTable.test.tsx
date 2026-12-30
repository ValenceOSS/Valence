import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { DataTable } from "./DataTable";
import type { DataTableColumn } from "./DataTable.types";
import { rowActionsColumn } from "./rowActionsColumn";

type Film = { id: string; title: string; year: number };

const rows: Film[] = [
  { id: "heat", title: "Heat", year: 1995 },
  { id: "arrival", title: "Arrival", year: 2016 },
  { id: "alien", title: "Alien", year: 1979 },
];

const columns: DataTableColumn<Film>[] = [
  { accessorKey: "title", header: "Title" },
  { accessorKey: "year", header: "Year" },
];

const titles = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0]?.textContent ?? "");

const placeRows = () => {
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function top(
    this: HTMLElement,
  ) {
    return this.parentElement === null ? 0 : [...this.parentElement.children].indexOf(this) * 40;
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(40);
};

describe("DataTable", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lays out its rows under a named table", () => {
    render(<DataTable label="Films" columns={columns} rows={rows} getRowId={(r) => r.id} />);
    expect(screen.getByRole("table", { name: "Films" })).toBeInTheDocument();
    expect(titles()).toEqual(["Heat", "Arrival", "Alien"]);
  });

  it("sorts a number column largest first, then smallest", async () => {
    render(<DataTable label="Films" columns={columns} rows={rows} getRowId={(r) => r.id} />);
    await userEvent.click(screen.getByRole("button", { name: /Year/u }));
    expect(titles()).toEqual(["Arrival", "Heat", "Alien"]);
    await userEvent.click(screen.getByRole("button", { name: /Year/u }));
    expect(titles()).toEqual(["Alien", "Heat", "Arrival"]);
  });

  it("finds rows by what they say", async () => {
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        search
        searchLabel="Search films"
      />,
    );
    await userEvent.type(screen.getByLabelText("Search films"), "ar");
    expect(titles()).toEqual(["Arrival"]);
  });

  it("opens a row", async () => {
    const onChooseRow = vi.fn();
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        onChooseRow={onChooseRow}
      />,
    );
    await userEvent.click(screen.getByText("Heat"));
    expect(onChooseRow).toHaveBeenCalledWith(rows[0]);
  });

  it("shows what to say when there are no rows", () => {
    render(<DataTable label="Films" columns={columns} rows={[]} empty="No films yet" />);
    expect(screen.getByText("No films yet")).toBeInTheDocument();
  });

  it("acts on ticked rows", async () => {
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        getRowName={(r) => r.title}
        selectable
        selectionActions={(picked) => <span>{picked.length} to delete</span>}
      />,
    );
    await userEvent.click(screen.getByRole("checkbox", { name: /Heat/u }));
    expect(screen.getByRole("toolbar", { name: "1 selected" })).toHaveTextContent("1 to delete");
  });

  it("gives each row its own menu", async () => {
    const onClick = vi.fn();
    const withActions = [
      ...columns,
      rowActionsColumn<Film>(
        (r) => r.title,
        () => <DropdownItem onClick={onClick}>Rename</DropdownItem>,
      ),
    ];
    render(<DataTable label="Films" columns={withActions} rows={rows} getRowId={(r) => r.id} />);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Arrival" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Rename" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
  it("moves a row with the arrow keys and says where it went", () => {
    const onReorder = vi.fn();
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        getRowName={(r) => r.title}
        onReorder={onReorder}
      />,
    );
    const grip = screen.getByRole("button", { name: /Move Heat/u });
    fireEvent.keyDown(grip, { key: "ArrowDown" });
    expect(onReorder).toHaveBeenLastCalledWith(["arrival", "heat", "alien"]);
    expect(
      screen
        .getAllByRole("row")
        .slice(1)
        .map((row) => row.dataset.id),
    ).toEqual(["arrival", "heat", "alien"]);
    expect(screen.getByText("Moved to 2 of 3")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("button", { name: /Move Arrival/u }), { key: "ArrowUp" });
    expect(onReorder).toHaveBeenCalledOnce();
    fireEvent.keyDown(grip, { key: "Tab" });
    expect(onReorder).toHaveBeenCalledOnce();
  });

  it("drags a row into place by its grip", () => {
    const onReorder = vi.fn();
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        getRowName={(r) => r.title}
        onReorder={onReorder}
      />,
    );
    const at = (id: string, top: number) => {
      const row = document.querySelector<HTMLElement>(`tr[data-id="${id}"]`)!;
      row.getBoundingClientRect = () => DOMRect.fromRect({ x: 0, y: top, width: 400, height: 40 });
    };
    at("heat", 0);
    at("arrival", 40);
    at("alien", 80);
    fireEvent.pointerDown(screen.getByRole("button", { name: /Move Heat/u }), { button: 2 });
    fireEvent.pointerDown(screen.getByRole("button", { name: /Move Heat/u }), { button: 0 });
    act(() => {
      window.dispatchEvent(new MouseEvent("pointermove", { clientY: 110 }));
      window.dispatchEvent(new MouseEvent("pointermove", { clientY: 110 }));
      window.dispatchEvent(new MouseEvent("pointerup"));
    });
    expect(onReorder).toHaveBeenCalledWith(["arrival", "alien", "heat"]);
    expect(screen.getByText("Moved to 3 of 3")).toBeInTheDocument();
  });

  it("opens nested rows from their opener or by choosing the row", async () => {
    type Show = { id: string; title: string; year: number; seasons?: Show[] };
    const shows: Show[] = [
      {
        id: "sev",
        title: "Severance",
        year: 2022,
        seasons: [{ id: "s1", title: "Season 1", year: 2022 }],
      },
      { id: "dark", title: "Dark", year: 2017 },
    ];
    const showColumns: DataTableColumn<Show>[] = [
      { accessorKey: "title", header: "Title" },
      { accessorKey: "year", header: "Year" },
    ];
    render(
      <DataTable
        label="Shows"
        columns={showColumns}
        rows={shows}
        getRowId={(r) => r.id}
        getRowName={(r) => r.title}
        getSubRows={(r) => r.seasons}
        expandsOnChoose
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open Severance" }));
    expect(screen.getByText("Season 1")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Close Severance" }));
    expect(screen.queryByText("Season 1")).not.toBeInTheDocument();
    const row = screen.getByText("Severance").closest("tr")!;
    fireEvent.keyDown(row, { key: "Enter" });
    expect(screen.getByText("Season 1")).toBeInTheDocument();
    fireEvent.click(row);
    expect(screen.queryByText("Season 1")).not.toBeInTheDocument();
  });

  it("chooses a row from the keyboard but not from a control inside it", async () => {
    const onChooseRow = vi.fn();
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        getRowName={(r) => r.title}
        selectable
        onChooseRow={onChooseRow}
      />,
    );
    const row = screen.getByText("Alien").closest("tr")!;
    fireEvent.keyDown(row, { key: " " });
    expect(onChooseRow).toHaveBeenCalledWith(rows[2]);
    fireEvent.keyDown(row, { key: "a" });
    await userEvent.click(screen.getByRole("checkbox", { name: /Alien/u }));
    expect(onChooseRow).toHaveBeenCalledOnce();
    fireEvent.focus(row);
    expect(row).toHaveAttribute("data-lit");
  });

  it("filters a column from its header menu", async () => {
    type Kind = { id: string; title: string; kind: string };
    const kinds: Kind[] = [
      { id: "a", title: "Heat", kind: "film" },
      { id: "b", title: "Dark", kind: "show" },
    ];
    render(
      <DataTable
        label="Library"
        columns={[
          { accessorKey: "title", header: "Title" },
          {
            accessorKey: "kind",
            header: "Kind",
            meta: {
              filterOptions: [
                { id: "film", label: "Films" },
                { id: "show", label: "Shows" },
              ],
            },
          },
          {
            accessorKey: "id",
            header: "Code",
            enableSorting: false,
            meta: { filterOptions: [{ id: "a", label: "A" }], filterLabel: "Filter codes" },
          },
        ]}
        rows={kinds}
        getRowId={(r) => r.id}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Filter Kind" }));
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "Shows" }));
    expect(titles()).toEqual(["Dark"]);
    await userEvent.click(screen.getByRole("button", { name: "Filter Kind" }));
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "All" }));
    expect(titles()).toEqual(["Heat", "Dark"]);
    await userEvent.click(screen.getByRole("button", { name: "Filter codes" }));
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "A" }));
    expect(titles()).toEqual(["Heat"]);
  });

  it("hides a column from the columns menu", async () => {
    render(
      <DataTable
        label="Films"
        columns={[
          { accessorKey: "title", header: "Title" },
          { accessorKey: "year", header: "Year", enableHiding: true },
        ]}
        rows={rows}
        getRowId={(r) => r.id}
        columnsMenu
      />,
    );
    expect(screen.getByRole("columnheader", { name: /Year/u })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Columns" }));
    await userEvent.click(await screen.findByRole("menuitemcheckbox", { name: "Year" }));
    expect(screen.queryByRole("columnheader", { name: /Year/u })).not.toBeInTheDocument();
  });

  it("pages through its rows and tells the page it moved to", async () => {
    const onPageChange = vi.fn();
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        pageSize={2}
        onPageChange={onPageChange}
      />,
    );
    expect(screen.getByText("Rows 1–2 of 3")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenCalledWith(1);
    expect(titles()).toEqual(["Alien"]);
  });

  it("counts pages from a total it is given, and one more while more rows can come", () => {
    const { rerender } = render(
      <DataTable label="Films" columns={columns} rows={rows} pageSize={2} totalRows={9} page={1} />,
    );
    expect(screen.getByText("Rows 3–4 of 9")).toBeInTheDocument();
    rerender(<DataTable label="Films" columns={columns} rows={rows} pageSize={2} hasMoreRows />);
    expect(screen.getByText("Rows 1–2")).toBeInTheDocument();
  });

  it("draws more rows as it is scrolled to the end", () => {
    const many = Array.from({ length: 12 }, (_, n) => ({
      id: `f${n}`,
      title: `Film ${n}`,
      year: 2000 + n,
    }));
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={many}
        getRowId={(r) => r.id}
        pageSize={5}
        growsOnScroll
      />,
    );
    expect(screen.getByText("Showing 5 of 12; scroll for more")).toBeInTheDocument();
    const scroller = screen.getByRole("table").parentElement!;
    Object.defineProperty(scroller, "scrollHeight", { value: 400, configurable: true });
    Object.defineProperty(scroller, "clientHeight", { value: 380, configurable: true });
    fireEvent.scroll(scroller);
    expect(screen.getByText("Showing 10 of 12; scroll for more")).toBeInTheDocument();
  });

  it("asks for more rows near the end and shows them loading", () => {
    const onReachEnd = vi.fn();
    const { rerender } = render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        totalRows={40}
        hasMoreRows
        onReachEnd={onReachEnd}
      />,
    );
    expect(onReachEnd).toHaveBeenCalled();
    expect(screen.getByText("3 of 40 rows")).toBeInTheDocument();
    rerender(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        hasMoreRows
        loadingMore
        onReachEnd={onReachEnd}
      />,
    );
    expect(screen.getAllByText("Loading more").length).toBeGreaterThan(0);
    expect(screen.getByText("3 rows")).toBeInTheDocument();
  });

  it("draws a long list a window at a time", () => {
    const many = Array.from({ length: 120 }, (_, n) => ({
      id: `f${n}`,
      title: `Film ${n}`,
      year: 2000,
    }));
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={many}
        getRowId={(r) => r.id}
        virtual
        height="compact"
      />,
    );
    expect(screen.getByText("Film 0")).toBeInTheDocument();
    expect(screen.queryByText("Film 119")).not.toBeInTheDocument();
  });

  it("leaves sorting to whoever owns it", async () => {
    const onSortingChange = vi.fn();
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        sorting={{ id: "year", descending: true }}
        onSortingChange={onSortingChange}
      />,
    );
    expect(screen.getByRole("columnheader", { name: /Year/u })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
    await userEvent.click(screen.getByRole("button", { name: /Year/u }));
    expect(onSortingChange).toHaveBeenCalledWith({ id: "year", descending: false });
    await userEvent.click(screen.getByRole("button", { name: /Title/u }));
    expect(titles()).toEqual(["Heat", "Arrival", "Alien"]);
  });

  it("still sorts the rows it holds when told to while telling whoever owns the sort", async () => {
    const onSortingChange = vi.fn();
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        sorting={{ id: "year", descending: true }}
        onSortingChange={onSortingChange}
        sortsHeldRows
      />,
    );
    expect(titles()).toEqual(["Arrival", "Heat", "Alien"]);
    await userEvent.click(screen.getByRole("button", { name: /Year/u }));
    expect(onSortingChange).toHaveBeenCalledWith({ id: "year", descending: false });
  });

  it("offers to open a row whose rows beneath are not known yet", () => {
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        getRowName={(r) => r.title}
        canOpen={(r) => r.id === "heat"}
      />,
    );
    expect(screen.getByRole("button", { name: "Open Heat" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Open Alien" })).not.toBeInTheDocument();
  });

  it("pins columns to its edges and resizes the rest", () => {
    render(
      <DataTable
        label="Films"
        columns={[
          {
            accessorKey: "title",
            header: "Title",
            meta: { end: true, center: true, lineBefore: true, hidesOnPhones: true, fills: true },
          },
          { accessorKey: "year", header: "Year" },
          { accessorKey: "id", header: "Code" },
        ]}
        rows={rows}
        getRowId={(r) => r.id}
        pinned={{ start: ["title"], end: ["id"] }}
        resizable
        widths="fit"
        look="flush"
      />,
    );
    expect(screen.getByRole("columnheader", { name: /Title/u })).toHaveAttribute(
      "data-pin",
      "start",
    );
    expect(screen.getByRole("columnheader", { name: /Code/u })).toHaveAttribute("data-pin", "end");
    const handle = screen.getByRole("separator", { name: "Resize Year" });
    fireEvent.doubleClick(handle);
    fireEvent.pointerDown(handle);
    const scroller = screen.getByRole("table").parentElement!;
    Object.defineProperty(scroller, "scrollLeft", { value: 40, configurable: true });
    fireEvent.scroll(scroller);
    expect(scroller).toHaveAttribute("data-scrolled-across");
  });

  it("lights the row under the pointer and lets go when it leaves", () => {
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        onChooseRow={() => undefined}
      />,
    );
    const cell = screen.getByText("Arrival");
    const body = cell.closest("tbody")!;
    fireEvent.pointerMove(cell, { pointerType: "mouse", clientX: 10, clientY: 10 });
    expect(cell.closest("tr")).toHaveAttribute("data-lit");
    fireEvent.pointerMove(cell, { pointerType: "touch" });
    fireEvent.pointerLeave(body);
    expect(cell.closest("tr")).not.toHaveAttribute("data-lit");
  });

  it("ticks every row, then clears them", async () => {
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        getRowName={(r) => r.title}
        selectable
        pageSize={2}
      />,
    );
    await userEvent.click(screen.getByRole("checkbox", { name: "Select every row on this page" }));
    await userEvent.click(screen.getByRole("button", { name: "Select all 3" }));
    expect(screen.getByRole("toolbar", { name: "3 selected" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
  });
  it("names rows plainly when it is not told what to call them", () => {
    type Show = { id: string; title: string; seasons?: Show[] };
    const shows: Show[] = [
      { id: "sev", title: "Severance", seasons: [{ id: "s1", title: "Season 1" }] },
    ];
    render(
      <DataTable
        label="Shows"
        columns={[{ accessorKey: "title", header: "Title", meta: { name: "Show" } }]}
        rows={shows}
        getRowId={(r) => r.id}
        getSubRows={(r) => r.seasons}
        openAtFirst
        selectable
        onReorder={() => undefined}
        pinned={{ end: ["title"] }}
        growsOnScroll
      />,
    );
    expect(screen.getByRole("button", { name: "Close row" })).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox", { name: "Select row" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: "Move row" }).length).toBeGreaterThan(0);
    expect(screen.getByText("Season 1")).toBeInTheDocument();
    expect(screen.queryByText(/scroll for more/u)).not.toBeInTheDocument();
  });

  it("clears an owned sort on its third press, and starts unsorted when told none", async () => {
    const onSortingChange = vi.fn();
    const { rerender } = render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        onSortingChange={onSortingChange}
        sorting={null}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Title/u }));
    expect(onSortingChange).toHaveBeenLastCalledWith({ id: "title", descending: false });
    rerender(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        onSortingChange={onSortingChange}
        sorting={{ id: "title", descending: true }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Title/u }));
    expect(onSortingChange).toHaveBeenLastCalledWith(null);
  });

  it("glides rows to their new places when sorted, keeping the one under the pointer lit", async () => {
    placeRows();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 0, width: 600, height: 200 }),
    );
    const animate = vi.spyOn(HTMLElement.prototype, "animate");
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        onChooseRow={() => undefined}
      />,
    );
    fireEvent.pointerMove(screen.getByText("Heat"), {
      pointerType: "mouse",
      clientX: 20,
      clientY: 90,
    });
    await userEvent.click(screen.getByRole("button", { name: /Year/u }));
    expect(animate).toHaveBeenCalled();
    fireEvent.pointerMove(screen.getByText("Heat"), {
      pointerType: "mouse",
      clientX: 900,
      clientY: 90,
    });
    await userEvent.click(screen.getByRole("button", { name: /Year/u }));
  });

  it("keeps the row it is dragging lit while the pointer moves over the others", () => {
    placeRows();
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        getRowName={(r) => r.title}
        onReorder={() => undefined}
      />,
    );
    fireEvent.pointerDown(screen.getByRole("button", { name: /Move Heat/u }), { button: 0 });
    fireEvent.pointerMove(screen.getByText("Alien"), {
      pointerType: "mouse",
      clientX: 10,
      clientY: 100,
    });
    expect(screen.getByText("Alien").closest("tr")).not.toHaveAttribute("data-lit");
    fireEvent.pointerLeave(screen.getByText("Alien").closest("tbody")!);
    act(() => {
      window.dispatchEvent(new MouseEvent("pointerup"));
    });
  });

  it("does not ask for more rows while some are loading or none are near the end", () => {
    const onReachEnd = vi.fn();
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(5000);
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        hasMoreRows
        loadingMore
        onReachEnd={onReachEnd}
      />,
    );
    fireEvent.scroll(screen.getByRole("table").parentElement!);
    expect(onReachEnd).not.toHaveBeenCalled();
  });

  it("pads the space above and below the rows it draws of a long list", () => {
    placeRows();
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(600);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 0, width: 600, height: 400 }),
    );
    const many = Array.from({ length: 300 }, (_, n) => ({
      id: `f${n}`,
      title: `Film ${n}`,
      year: 2000,
    }));
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={many}
        getRowId={(r) => r.id}
        virtual
        height="fill"
      />,
    );
    const scroller = screen.getByRole("table").parentElement!;
    scroller.scrollTop = 4000;
    fireEvent.scroll(scroller);
    expect(screen.getAllByRole("row", { hidden: true }).length).toBeLessThan(300);
  });

  it("measures its edges again when the rows themselves grow or shrink", () => {
    const watched: Element[] = [];

    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe(target: Element) {
          watched.push(target);
        }

        unobserve() {}

        disconnect() {}
      },
    );

    const { container } = render(<DataTable label="Films" columns={columns} rows={rows} />);

    expect(watched).toContain(container.querySelector(".v-table-grid"));

    vi.unstubAllGlobals();
  });
});
