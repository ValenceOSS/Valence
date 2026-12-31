import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { FileManager } from "@ValenceLabs/core/components/FileManager/FileManager";
import type { FileEntry } from "@ValenceLabs/core/components/FileManager/FileManager.types";

const fine = vi.hoisted(() => ({ is: true }));
vi.mock("@ValenceLabs/core/functions/hasFinePointer", () => ({ hasFinePointer: () => fine.is }));

const TREE: Record<string, FileEntry[]> = {
  "/": [
    { id: "/films", name: "Films", kind: "folder" },
    { id: "/shows", name: "Shows", kind: "folder" },
  ],
  "/films": [
    { id: "/films/heat.mkv", name: "Heat.mkv", kind: "video", size: "4 GB", sizeBytes: 4 },
    { id: "/films/alien.mkv", name: "Alien.mkv", kind: "video", size: "9 GB", sizeBytes: 9 },
    { id: "/films/ran.mkv", name: "Ran.mkv", kind: "video", size: "1 GB", sizeBytes: 1 },
  ],
  "/shows": [],
};

const trailOf = (at: string) =>
  at === "/"
    ? [{ value: "/", label: "Media" }]
    : [
        { value: "/", label: "Media" },
        { value: at, label: at.slice(1) },
      ];

const Harness = (props: Partial<Parameters<typeof FileManager>[0]>) => {
  const [at, setAt] = useState("/");
  return (
    <FileManager
      label="Files"
      trail={trailOf(at)}
      onNavigate={setAt}
      entries={TREE[at] ?? []}
      {...props}
    />
  );
};

const names = () =>
  [...document.querySelectorAll("[data-entry]")].map((one) => one.getAttribute("data-entry"));

describe("FileManager", () => {
  beforeEach(() => {
    fine.is = true;
  });

  it("opens a folder with a double click and comes back", async () => {
    render(<Harness />);
    await userEvent.dblClick(screen.getByRole("row", { name: /Films/ }));
    expect(screen.getByText("Heat.mkv")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Shows")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Forward" }));
    expect(screen.getByText("Alien.mkv")).toBeInTheDocument();
  });

  it("opens with a single tap on a touch screen", async () => {
    fine.is = false;
    render(<Harness />);
    await userEvent.click(screen.getByRole("row", { name: /Films/ }));
    expect(screen.getByText("Heat.mkv")).toBeInTheDocument();
  });

  it("sorts folders first, then by the heading pressed", async () => {
    render(<Harness />);
    await userEvent.dblClick(screen.getByRole("row", { name: /Films/ }));
    expect(names()).toEqual(["/films/alien.mkv", "/films/heat.mkv", "/films/ran.mkv"]);
    await userEvent.click(screen.getByRole("button", { name: /Size/ }));
    expect(names()[0]).toBe("/films/ran.mkv");
    await userEvent.click(screen.getByRole("button", { name: /Size/ }));
    expect(names()[0]).toBe("/films/alien.mkv");
  });

  it("picks with clicks, modified clicks and arrows, telling the selection", async () => {
    const onSelectedChange = vi.fn();
    const inspect = vi.fn(() => null);
    const user = userEvent.setup();
    render(<Harness onSelectedChange={onSelectedChange} inspect={inspect} />);
    await user.dblClick(screen.getByRole("row", { name: /Films/ }));
    await user.click(screen.getByRole("row", { name: /Alien/ }));
    expect(onSelectedChange).toHaveBeenLastCalledWith(["/films/alien.mkv"]);
    await user.keyboard("{Shift>}");
    await user.click(screen.getByRole("row", { name: /Ran/ }));
    await user.keyboard("{/Shift}");
    expect(onSelectedChange).toHaveBeenLastCalledWith([
      "/films/alien.mkv",
      "/films/heat.mkv",
      "/films/ran.mkv",
    ]);
    expect(screen.getByText("3 items selected")).toBeInTheDocument();
    await user.keyboard("{ArrowUp}");
    expect(onSelectedChange).toHaveBeenLastCalledWith(["/films/heat.mkv"]);
    expect(screen.getByRole("complementary", { name: "Details" })).toHaveTextContent("Heat.mkv");
    await user.keyboard("{Escape}");
    expect(onSelectedChange).toHaveBeenLastCalledWith([]);
  });

  it("opens a file with Enter", async () => {
    const onOpen = vi.fn();
    render(<Harness onOpen={onOpen} />);
    await userEvent.dblClick(screen.getByRole("row", { name: /Films/ }));
    await userEvent.click(screen.getByRole("row", { name: /Heat/ }));
    await userEvent.keyboard("{Enter}");
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ name: "Heat.mkv" }));
  });

  it("switches to tiles and to columns walking down from the top", async () => {
    render(<Harness levels={[{ id: "/", entries: TREE["/"] ?? [] }]} />);
    const views = screen.getByRole("group", { name: "View as" });
    await userEvent.click(within(views).getByRole("button", { name: "Grid" }));
    expect(screen.getByText("Films")).toBeInTheDocument();
    await userEvent.click(within(views).getByRole("button", { name: "Columns" }));
    expect(screen.getAllByText("Films").length).toBeGreaterThan(0);
  });

  it("opens an entry's menu where it is right-clicked, choosing it", async () => {
    const onSelectedChange = vi.fn();
    render(
      <Harness
        onSelectedChange={onSelectedChange}
        menuOf={(entry) => <DropdownItem>{`Rename ${entry.name}`}</DropdownItem>}
      />,
    );
    fireEvent.contextMenu(screen.getByRole("row", { name: /Films/ }));
    expect(await screen.findByRole("menuitem", { name: "Rename Films" })).toBeInTheDocument();
    expect(onSelectedChange).toHaveBeenLastCalledWith(["/films"]);
  });

  it("says so when a folder is empty", async () => {
    render(<Harness />);
    await userEvent.dblClick(screen.getByRole("row", { name: /Shows/ }));
    expect(screen.getByText("This folder is empty")).toBeInTheDocument();
  });

  it("offers actions for what is selected and searches when asked", async () => {
    const onSearchChange = vi.fn();
    render(
      <Harness
        onSearchChange={onSearchChange}
        selectionActions={(chosen) => <span>{`Move ${String(chosen.length)}`}</span>}
      />,
    );
    await userEvent.click(screen.getByRole("row", { name: /Films/ }));
    expect(screen.getByText("Move 1")).toBeInTheDocument();
    await userEvent.type(screen.getByRole("searchbox", { name: "Search this folder" }), "h");
    expect(onSearchChange).toHaveBeenCalledWith("h");
  });

  it("moves what is dragged onto a folder", () => {
    const onMove = vi.fn();
    render(<Harness onMove={onMove} />);
    const films = screen.getByRole("row", { name: /Films/ });
    const shows = screen.getByRole("row", { name: /Shows/ });
    const store = new Map<string, string>();
    const types: string[] = [];
    const dataTransfer = {
      types,
      files: [],
      effectAllowed: "none",
      setData: (type: string, value: string) => {
        store.set(type, value);
        dataTransfer.types.push(type);
      },
    };
    fireEvent.dragStart(shows, { dataTransfer });
    fireEvent.dragOver(films, { dataTransfer });
    expect(films).toHaveAttribute("data-drop");
    fireEvent.drop(films, { dataTransfer });
    expect(onMove).toHaveBeenCalledWith(["/shows"], "/films");
  });

  it("uploads files dropped from outside into the folder they land on, or the open one", () => {
    const onDropFiles = vi.fn();
    render(<Harness onDropFiles={onDropFiles} />);
    const file = new File(["x"], "heat.mkv");
    const dataTransfer = { types: ["Files"], files: [file] };
    fireEvent.drop(screen.getByRole("row", { name: /Films/ }), { dataTransfer });
    expect(onDropFiles).toHaveBeenLastCalledWith([file], "/films");
    const body = screen.getByRole("row", { name: /Films/ }).closest(".overflow-auto");
    if (body === null) throw new Error("missing body");
    fireEvent.dragOver(body, { dataTransfer });
    expect(screen.getByText("Drop to upload here")).toBeInTheDocument();
    fireEvent.drop(body, { dataTransfer });
    expect(onDropFiles).toHaveBeenLastCalledWith([file], "/");
  });
});
