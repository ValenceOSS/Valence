import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HrefOf } from "@ValenceScreens/navigation/HrefOf";
import { CastGrid } from "@ValenceScreens/components/CastGrid/CastGrid";

const members = Array.from({ length: 14 }, (_, at) => ({
  name: `Player ${(at + 1).toString()}`,
  role: `Part ${(at + 1).toString()}`,
  imageUrl: null,
}));

/**
 * jsdom lays nothing out and scrolls nothing, so the row has to be told how wide it is and how much
 * of it runs off the edge.
 */
const rowOf = (visible: number, whole: number) => {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    value: visible,
  });
  Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
    configurable: true,
    value: whole,
  });
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("CastGrid", () => {
  it("draws everybody, since the row scrolls rather than swapping who is on it", () => {
    rowOf(1100, 2400);
    render(<CastGrid members={members} />);

    expect(screen.getAllByText(/Player /)).toHaveLength(14);
  });

  it("offers arrows to turn by, since a mouse cannot scroll a row sideways", () => {
    rowOf(1100, 2400);
    render(<CastGrid members={members} />);

    expect(screen.getAllByRole("button", { name: /a page of/ })).toHaveLength(2);
  });

  it("takes the arrow as a request to scroll there", async () => {
    const scrollTo = vi.fn();

    Object.defineProperty(HTMLElement.prototype, "scrollTo", {
      configurable: true,
      value: scrollTo,
    });
    rowOf(1100, 2400);

    const user = userEvent.setup();
    render(<CastGrid members={members} />);

    await user.click(screen.getByRole("button", { name: /Forward a page of/ }));

    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: "smooth" }));
  });

  it("offers nowhere to turn when everybody already fits", () => {
    rowOf(1100, 1100);
    render(<CastGrid members={members.slice(0, 4)} />);

    expect(screen.queryByRole("button", { name: /a page of/ })).not.toBeInTheDocument();
  });

  it("draws a figure for a performer the catalogue has no photograph of", () => {
    const { container } = render(
      <CastGrid
        members={[{ personId: 1245, name: "Amy Adams", role: "Louise", imageUrl: null }]}
      />,
    );

    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("A")).toBeInTheDocument();
  });

  it("will not open a name the catalogue never matched", () => {
    const onOpenPerson = vi.fn();

    render(
      <CastGrid
        members={[{ personId: null, name: "Amy Adams", role: "Louise", imageUrl: null }]}
        onOpenPerson={onOpenPerson}
      />,
    );

    expect(screen.queryByRole("button", { name: "About Amy Adams" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "About Amy Adams" })).not.toBeInTheDocument();
    expect(onOpenPerson).not.toHaveBeenCalled();
  });

  it("makes a performer who can be opened a link, which a plain click still opens here", async () => {
    const onOpenPerson = vi.fn();
    const user = userEvent.setup();

    render(
      <HrefOf.Provider value={(change) => `/home?person=${String(change.person)}`}>
        <CastGrid
          members={[{ personId: 7, name: "Amy Adams", role: "Louise", imageUrl: null }]}
          onOpenPerson={onOpenPerson}
        />
      </HrefOf.Provider>,
    );

    const link = screen.getByRole("link", { name: "About Amy Adams" });

    expect(link).toHaveAttribute("href", "/home?person=7");

    await user.click(link);

    expect(onOpenPerson).toHaveBeenCalledWith(expect.objectContaining({ personId: 7 }));
  });
});
