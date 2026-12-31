import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Film, Tv } from "@keyline-icons/react";
import { describe, expect, it, vi } from "vitest";
import { Sidebar } from "@ValenceLabs/core/components/Sidebar/Sidebar";

const groups = [
  {
    id: "library",
    label: "Library",
    foldable: true,
    items: [
      { value: "films", label: "Films", icon: Film },
      { value: "shows", label: "Shows", icon: Tv, count: 3 },
    ],
  },
];

describe("Sidebar", () => {
  it("marks where you are and goes elsewhere", async () => {
    const onNavigate = vi.fn();
    render(<Sidebar label="Main" groups={groups} value="films" onNavigate={onNavigate} />);
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Films/u })).toHaveAttribute("aria-current", "page");
    await userEvent.click(screen.getByRole("button", { name: /Shows/u }));
    expect(onNavigate).toHaveBeenCalledWith("shows");
  });

  it("tucks into a rail", async () => {
    const onStateChange = vi.fn();
    render(
      <Sidebar
        label="Main"
        groups={groups}
        value="films"
        onNavigate={() => undefined}
        state="open"
        onStateChange={onStateChange}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Close the sidebar" }));
    expect(onStateChange).toHaveBeenCalledWith("rail");
  });
  it("shows a heading and footer when open, and lays its groups as cards", () => {
    const plain = [
      { id: "home", items: [{ value: "home", label: "Home", icon: Film }] },
      { id: "more", label: "More", items: [{ value: "shows", label: "Shows", icon: Tv }] },
    ];
    const { rerender } = render(
      <Sidebar
        label="Main"
        groups={[...groups, ...plain]}
        value="home"
        onNavigate={() => undefined}
        layout="cards"
        look="floating"
        header={<span>Valence</span>}
        lead={<span>Search</span>}
        footer={<span>Signed in</span>}
      />,
    );
    expect(screen.getByText("Valence")).toBeInTheDocument();
    expect(screen.getByText("Search")).toBeInTheDocument();
    expect(screen.getByText("Signed in")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "More" })).toBeInTheDocument();
    rerender(
      <Sidebar
        label="Main"
        groups={plain}
        value="shows"
        onNavigate={() => undefined}
        state="rail"
        onStateChange={() => undefined}
        header={<span>Valence</span>}
        lead={<span>Search</span>}
        footer={<span>Signed in</span>}
      />,
    );
    expect(screen.queryByText("Valence")).not.toBeInTheDocument();
    expect(screen.queryByText("Search")).not.toBeInTheDocument();
    expect(screen.queryByText("Signed in")).not.toBeInTheDocument();
  });

  it("lies along the top with no toggle, opening from a rail", async () => {
    const onStateChange = vi.fn();
    const { rerender } = render(
      <Sidebar
        label="Main"
        groups={groups}
        value="films"
        onNavigate={() => undefined}
        placement="top"
        state="hidden"
        onStateChange={onStateChange}
        footer="x"
      />,
    );
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav).toHaveAttribute("data-state", "open");
    expect(nav).toHaveAttribute("data-layout", "list");
    expect(screen.queryByRole("button", { name: /the sidebar/u })).not.toBeInTheDocument();
    rerender(
      <Sidebar
        label="Main"
        groups={groups}
        value="films"
        onNavigate={() => undefined}
        state="rail"
        onStateChange={onStateChange}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open the sidebar" }));
    expect(onStateChange).toHaveBeenCalledWith("open");
  });

  it("scrolls a page chosen elsewhere into view and lets go of the light when focus leaves", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const { rerender } = render(
      <Sidebar label="Main" groups={groups} value="films" onNavigate={() => undefined} />,
    );
    rerender(<Sidebar label="Main" groups={groups} value="shows" onNavigate={() => undefined} />);
    expect(scrollIntoView).toHaveBeenCalled();
    const films = screen.getByRole("button", { name: /Films/u });
    fireEvent.blur(films, { relatedTarget: screen.getByRole("button", { name: /Shows/u }) });
    fireEvent.blur(films, { relatedTarget: null });
  });
});
