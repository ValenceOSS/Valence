import { render, screen, waitFor, within } from "@testing-library/react";
import type { RenderResult } from "@testing-library/react";
import type { ReactElement } from "react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NavBar } from "@ValenceUI/NavBar";
import { ActionMenu } from "@ValenceUI/ActionMenu";
import type * as MotionReact from "motion/react";

const motion = vi.hoisted(() => ({ isReduced: false }));

vi.mock("motion/react", async () => ({
  ...(await vi.importActual<typeof MotionReact>("motion/react")),
  useReducedMotion: () => motion.isReduced,
  useReducedMotionConfig: () => motion.isReduced,
}));

const ITEMS = [
  { id: "home", label: "Home" },
  { id: "films", label: "Films" },
];

const props = { items: ITEMS, selectedId: "home", onSelect: vi.fn() };

const drawBar = async (bar: ReactElement): Promise<RenderResult> => {
  const drawn = render(bar);
  const capsule = drawn.container.querySelector(".valence-rail")?.parentElement;

  await waitFor(() => {
    expect(capsule).toHaveStyle({ width: "auto" });
  });

  return drawn;
};

afterEach(() => {
  motion.isReduced = false;
});

describe("NavBar", () => {
  it("offers a choice of library beside a place that has more than one, and tells what is chosen", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(
      <NavBar
        {...props}
        items={[
          { id: "home", label: "Home" },
          {
            id: "films",
            label: "Films",
            choices: {
              label: "Which films library",
              options: [
                { id: "all", label: "All film libraries" },
                { id: "lib-4k", label: "4K films" },
              ],
              selectedId: "all",
              onSelect,
            },
          },
        ]}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Which films library" }));
    await user.click(await screen.findByRole("menuitemradio", { name: /4K films/ }));

    expect(onSelect).toHaveBeenCalledWith("lib-4k");
  });

  it("offers the libraries when the pointer rests on the place itself, and goes there when pressed", async () => {
    const onSelect = vi.fn();
    const onChoose = vi.fn();
    const user = userEvent.setup();

    render(
      <NavBar
        {...props}
        onSelect={onSelect}
        items={[
          { id: "home", label: "Home" },
          {
            id: "films",
            label: "Films",
            choices: {
              label: "Which films library",
              options: [
                { id: "all", label: "All film libraries" },
                { id: "lib-4k", label: "4K films" },
              ],
              selectedId: "all",
              onSelect: onChoose,
            },
          },
        ]}
      />,
    );

    await user.hover(screen.getByRole("button", { name: "Films" }));
    await user.click(await screen.findByRole("menuitemradio", { name: /4K films/ }));

    expect(onChoose).toHaveBeenCalledWith("lib-4k");

    await user.click(screen.getByRole("button", { name: "Films" }));

    expect(onSelect).toHaveBeenCalledWith("films");
  });

  it("offers no choice beside a place that has only the one library", async () => {
    await drawBar(<NavBar {...props} />);

    expect(screen.queryByRole("button", { name: /Which/ })).not.toBeInTheDocument();
  });

  it("is clear at the top of a page, and painted in as far as the page says", async () => {
    const { container: top } = await drawBar(<NavBar {...props} solidity={0} />);
    const { container: halfway } = await drawBar(<NavBar {...props} solidity={0.5} />);

    expect(top.querySelector('[data-slot="nav-bar-fill"]')).toHaveStyle({ opacity: "0" });
    expect(halfway.querySelector('[data-slot="nav-bar-fill"]')).toHaveStyle({ opacity: "0.5" });
  });

  it("says which place is being stood on", async () => {
    await drawBar(<NavBar {...props} />);

    expect(screen.getByRole("button", { name: "Home" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Films" })).not.toHaveAttribute("aria-current");
  });

  it("shows where you are in a way the pointer cannot take away", async () => {
    const actor = userEvent.setup();

    render(<NavBar {...props} />);

    const here = screen.getByRole("button", { name: "Home" });
    const elsewhere = screen.getByRole("button", { name: "Films" });

    expect(here).toHaveAttribute("aria-current", "page");

    await actor.hover(elsewhere);

    expect(here).toHaveAttribute("aria-current", "page");
    expect(here).toHaveClass("text-text");
    expect(here).not.toHaveClass("text-text-muted");
    expect(elsewhere).not.toHaveAttribute("aria-current");
  });

  it("carries the mark to whatever the pointer rests on, and back when it leaves", async () => {
    const actor = userEvent.setup();
    const { container } = render(<NavBar {...props} />);

    await actor.hover(screen.getByRole("button", { name: "Films" }));

    expect(container.querySelector('[data-mark="nav-bar-places"]')?.closest("button")).toBe(
      screen.getByRole("button", { name: "Films" }),
    );

    await actor.unhover(screen.getByRole("navigation", { name: "Sections" }));

    expect(container.querySelector('[data-mark="nav-bar-places"]')?.closest("button")).toBe(
      screen.getByRole("button", { name: "Home" }),
    );
  });

  it("goes where it is asked", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(<NavBar {...props} onSelect={onSelect} />);

    await user.click(screen.getByRole("button", { name: "Films" }));

    expect(onSelect).toHaveBeenCalledWith("films");
  });

  it("names a tool a pointer rests on, since a tool is only ever an icon", async () => {
    const user = userEvent.setup();

    render(
      <NavBar
        {...props}
        actions={[{ id: "search", label: "Search", icon: <span />, onSelect: vi.fn() }]}
      />,
    );

    await user.hover(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByText("Search")).toBeInTheDocument();
  });

  it("does a tool where it stands rather than going somewhere", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(
      <NavBar {...props} actions={[{ id: "search", label: "Search", icon: null, onSelect }]} />,
    );

    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(onSelect).toHaveBeenCalled();
  });

  it("draws a tool that opens something as itself, not wrapped in a button", async () => {
    await drawBar(
      <NavBar
        {...props}
        actions={[
          {
            id: "bell",
            label: "Notifications",
            icon: null,
            control: <button type="button">Bell</button>,
          },
        ]}
      />,
    );

    expect(screen.getByRole("button", { name: "Bell" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Notifications" })).not.toBeInTheDocument();
  });

  it("says a tool is the current place, since search is both", async () => {
    await drawBar(
      <NavBar
        {...props}
        actions={[
          { id: "search", label: "Search", icon: null, isCurrent: true, onSelect: vi.fn() },
        ]}
      />,
    );

    expect(screen.getByRole("button", { name: "Search" })).toHaveAttribute("aria-current", "page");
  });
});

describe("what the bar can carry besides places", () => {
  it("fills the icon in for the place being stood on", async () => {
    await drawBar(
      <NavBar
        {...props}
        items={[
          {
            id: "home",
            label: "Home",
            icon: <span data-testid="outline" />,
            activeIcon: <span data-testid="filled" />,
          },
        ]}
      />,
    );

    expect(screen.getByTestId("filled")).toBeInTheDocument();
    expect(screen.queryByTestId("outline")).not.toBeInTheDocument();
  });

  it("falls back to the ordinary icon when a place has no filled one", async () => {
    await drawBar(
      <NavBar
        {...props}
        items={[{ id: "home", label: "Home", icon: <span data-testid="outline" /> }]}
      />,
    );

    expect(screen.getByTestId("outline")).toBeInTheDocument();
  });

  it("uncovers the filled drawing while a place is pointed at", async () => {
    const user = userEvent.setup();

    render(
      <NavBar
        {...props}
        items={[
          {
            id: "favourites",
            label: "Favourites",
            icon: <span data-testid="outline" />,
            activeIcon: <span data-testid="filled" />,
            gesture: "fill",
          },
        ]}
      />,
    );

    const covering = screen.getByTestId("filled").parentElement;

    expect(covering).toHaveStyle({ clipPath: "inset(100% 0% 0% 0%)" });

    await user.hover(screen.getByRole("button", { name: "Favourites" }));

    await waitFor(() => {
      expect(covering).toHaveStyle({ clipPath: "inset(0% 0% 0% 0%)" });
    });
  });
  it("holds an action still while its own panel is open", async () => {
    const user = userEvent.setup();

    render(
      <NavBar
        {...props}
        actions={[
          {
            id: "notifications",
            label: "Notifications",
            icon: <span data-testid="outline" aria-expanded="true" />,
            activeIcon: <span data-testid="filled" />,
            gesture: "fill",
            onSelect: vi.fn(),
          },
        ]}
      />,
    );

    const covering = screen.getByTestId("filled").parentElement;

    await user.hover(screen.getByRole("button", { name: "Notifications" }));

    await waitFor(() => {
      expect(covering).toHaveStyle({ clipPath: "inset(100% 0% 0% 0%)" });
    });
  });

  it("still answers a pointer on an action whose panel is shut", async () => {
    const user = userEvent.setup();

    render(
      <NavBar
        {...props}
        actions={[
          {
            id: "notifications",
            label: "Notifications",
            icon: <span data-testid="outline" />,
            activeIcon: <span data-testid="filled" />,
            gesture: "fill",
            onSelect: vi.fn(),
          },
        ]}
      />,
    );

    const covering = screen.getByTestId("filled").parentElement;

    expect(covering).toHaveStyle({ clipPath: "inset(100% 0% 0% 0%)" });

    await user.hover(screen.getByRole("button", { name: "Notifications" }));

    await waitFor(() => {
      expect(covering).not.toHaveStyle({ clipPath: "inset(100% 0% 0% 0%)" });
    });
  });
  it("holds a real menu\u2019s icon still once the menu is open", async () => {
    const user = userEvent.setup();

    render(
      <NavBar
        {...props}
        actions={[
          {
            id: "surprise",
            label: "Surprise",
            icon: <span />,
            gesture: "fill",
            activeIcon: <span data-testid="filled" />,
            control: (
              <ActionMenu
                label="Choose"
                trigger={<span data-testid="dice" />}
                groups={[{ items: [{ id: "anything", label: "Anything", onChoose: vi.fn() }] }]}
              />
            ),
          },
        ]}
      />,
    );

    await user.hover(screen.getByRole("button", { name: "Choose" }));
    await user.click(screen.getByRole("button", { name: "Choose" }));

    await waitFor(() => {
      expect(screen.getByRole("menuitem", { name: "Anything" })).toBeInTheDocument();
    });

    const wrapper = screen.getByTestId("dice").closest("[data-highlight]");

    expect(wrapper?.querySelector('[aria-expanded="true"]')).not.toBeNull();

    await waitFor(() => {
      expect(screen.getByTestId("dice").parentElement?.parentElement).toHaveStyle({
        transform: "scale(1)",
      });
    });
  });
});

describe("the place being stood on", () => {
  const WITH_ICONS = [
    {
      id: "home",
      label: "Home",
      icon: <span data-testid="home-icon" />,
      activeIcon: <span data-testid="home-icon-on" />,
      gesture: "fill" as const,
    },
    {
      id: "films",
      label: "Films",
      icon: <span data-testid="films-icon" />,
      activeIcon: <span data-testid="films-icon-on" />,
      gesture: "fill" as const,
    },
  ];

  it("holds its icon still, with nothing wiped over it when a pointer rests there", async () => {
    const actor = userEvent.setup();

    render(<NavBar items={WITH_ICONS} selectedId="home" onSelect={vi.fn()} />);

    const here = screen.getByRole("button", { name: "Home" });
    const elsewhere = screen.getByRole("button", { name: "Films" });

    await actor.hover(here);

    expect(within(here).queryByTestId("home-icon")).not.toBeInTheDocument();
    expect(within(here).getAllByTestId(/home-icon/)).toHaveLength(1);
    expect(within(elsewhere).getAllByTestId(/films-icon/)).toHaveLength(2);
  });

  it("keeps the mark on a place just pressed until the page says it is the one stood on", async () => {
    const actor = userEvent.setup();
    const { container, rerender } = render(<NavBar {...props} />);

    const films = screen.getByRole("button", { name: "Films" });

    await actor.click(films);

    expect(container.querySelector('[data-mark="nav-bar-places"]')?.closest("button")).toBe(films);

    rerender(<NavBar {...props} selectedId="films" />);

    expect(container.querySelector('[data-mark="nav-bar-places"]')?.closest("button")).toBe(films);
    expect(films).toHaveAttribute("aria-current", "page");
  });

  it("holds the mark where it was put when focus moves from one place to the next", async () => {
    const actor = userEvent.setup();
    const { container } = render(<NavBar {...props} />);

    const films = screen.getByRole("button", { name: "Films" });

    await actor.click(screen.getByRole("button", { name: "Home" }));
    await actor.click(films);

    expect(container.querySelector('[data-mark="nav-bar-places"]')?.closest("button")).toBe(films);
  });

  it("makes a place that has an address a link, which a plain click still goes to here", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(
      <NavBar
        items={[
          { id: "home", label: "Home", href: "/" },
          { id: "films", label: "Films", href: "/films" },
        ]}
        selectedId="home"
        onSelect={onSelect}
      />,
    );

    const films = screen.getByRole("link", { name: "Films" });

    expect(films).toHaveAttribute("href", "/films");
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");

    await user.click(films);

    expect(onSelect).toHaveBeenCalledWith("films");
  });
});
