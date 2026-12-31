import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RailCard } from "@ValenceLabs/core/components/RailCard/RailCard";
import { useRailCardClose } from "@ValenceLabs/core/components/RailCard/useRailCardClose";

const Done = () => {
  const close = useRailCardClose();

  return (
    <button type="button" onClick={close}>
      Done with Heat
    </button>
  );
};

const media = (matching: string[]) =>
  vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
    matches: matching.some((part) => query.includes(part)),
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }));

const placeCardsAt = (left: number, top = 100) =>
  vi
    .spyOn(Element.prototype, "getBoundingClientRect")
    .mockReturnValue(DOMRect.fromRect({ x: left, y: top, width: 160, height: 240 }));

const card = (name = "Heat", grows = true) => (
  <RailCard
    picture={`/${name}.jpg`}
    details={<p>{name} details</p>}
    pictureActions={<span>Play {name}</span>}
    grows={grows}
  >
    <span data-rest="">{name}</span>
  </RailCard>
);

const rest = async (name = "Heat", wait = 200) => {
  fireEvent.pointerEnter(screen.getByText(name).parentElement!, { pointerType: "mouse" });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(wait);
  });
};

const settle = async () => {
  await act(async () => {
    vi.advanceTimersByTime(400);
    await Promise.resolve();
  });
};

describe("RailCard", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(async () => {
    await settle();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("shows what it is and keeps its details for when it rises", () => {
    render(card());
    expect(screen.getByText("Heat")).toBeInTheDocument();
    expect(screen.queryByText("Heat details")).not.toBeInTheDocument();
  });

  it("opens out when a mouse rests on it and folds away on Escape", async () => {
    media(["pointer: fine"]);
    placeCardsAt(100);
    render(card());
    await rest();
    expect(screen.getByText("Heat details")).toBeInTheDocument();
    expect(screen.getByText("Play Heat")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    await settle();
    expect(screen.queryByText("Heat details")).not.toBeInTheDocument();
  });

  it("lays a preview over its opened picture", async () => {
    media(["pointer: fine"]);
    placeCardsAt(100);
    render(
      <RailCard picture="/Heat.jpg" details={<p>Heat details</p>} preview={<p>Heat trailer</p>}>
        <span data-rest="">Heat</span>
      </RailCard>,
    );
    expect(screen.queryByText("Heat trailer")).not.toBeInTheDocument();
    await rest();
    expect(screen.getByText("Heat trailer")).toBeInTheDocument();
  });

  it("opens what it stands for from anywhere on the opened card", async () => {
    media(["pointer: fine"]);
    placeCardsAt(100);
    const onPress = vi.fn();
    render(
      <RailCard
        picture="/Heat.jpg"
        details={<p>Heat details</p>}
        onPress={onPress}
        pressLabel="More about Heat"
      >
        <span data-rest="">Heat</span>
      </RailCard>,
    );
    await rest();
    fireEvent.click(screen.getByRole("button", { name: "More about Heat" }));
    expect(onPress).toHaveBeenCalledOnce();
  });

  it("lets its details fold it away, as after a choice that takes the card off the row", async () => {
    media(["pointer: fine"]);
    placeCardsAt(100);
    render(
      <RailCard picture="/Heat.jpg" details={<Done />}>
        <span data-rest="">Heat</span>
      </RailCard>,
    );
    await rest();
    fireEvent.click(screen.getByRole("button", { name: "Done with Heat" }));
    await settle();
    expect(screen.queryByRole("button", { name: "Done with Heat" })).not.toBeInTheDocument();
  });

  it("opens and closes at once when less motion is asked for", async () => {
    media(["pointer: fine", "reduce"]);
    placeCardsAt(100);
    render(card());
    await rest();
    const details = screen.getByText("Heat details");
    fireEvent.pointerLeave(details.parentElement!.parentElement!);
    expect(screen.queryByText("Heat details")).not.toBeInTheDocument();
  });

  it("stays put for touch, a coarse pointer, or when told not to grow", async () => {
    media([]);
    placeCardsAt(100);
    const { rerender } = render(card());
    fireEvent.pointerEnter(screen.getByText("Heat").parentElement!, { pointerType: "touch" });
    await rest();
    expect(screen.queryByText("Heat details")).not.toBeInTheDocument();
    vi.restoreAllMocks();
    media(["pointer: fine"]);
    placeCardsAt(100);
    rerender(card("Heat", false));
    await rest();
    expect(screen.queryByText("Heat details")).not.toBeInTheDocument();
  });

  it("does not open a card that is mostly off the screen", async () => {
    media(["pointer: fine"]);
    placeCardsAt(-150);
    render(card());
    await rest();
    expect(screen.queryByText("Heat details")).not.toBeInTheDocument();
  });

  it("stays open while one of its menus is open, then closes once it shuts", async () => {
    media(["pointer: fine", "reduce"]);
    placeCardsAt(100);
    render(card());
    await rest();
    const menu = document.createElement("div");
    menu.className = "dd-popup";
    document.body.append(menu);
    const panel = screen.getByText("Heat details").parentElement!.parentElement!;
    fireEvent.pointerLeave(panel);
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.pointerMove(window);
    expect(screen.getByText("Heat details")).toBeInTheDocument();
    menu.remove();
    fireEvent.pointerMove(window);
    expect(screen.queryByText("Heat details")).not.toBeInTheDocument();
  });

  it("lets one card open at a time, the next waiting its turn", async () => {
    media(["pointer: fine", "reduce"]);
    placeCardsAt(100);
    render(
      <>
        {card("Heat")}
        {card("Alien")}
      </>,
    );
    await rest("Heat");
    const alien = screen.getByText("Alien").parentElement!;
    vi.spyOn(alien, "matches").mockImplementation((selector) => selector === ":hover");
    await rest("Alien");
    expect(screen.queryByText("Alien details")).not.toBeInTheDocument();
    fireEvent.pointerMove(alien, { pointerType: "mouse" });
    fireEvent.pointerLeave(screen.getByText("Heat details").parentElement!.parentElement!);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(screen.getByText("Alien details")).toBeInTheDocument();
    fireEvent.pointerLeave(alien);
  });
  it("closes when the page scrolls, and moves its row on a sideways swipe", async () => {
    media(["pointer: fine"]);
    placeCardsAt(100);
    render(
      <div data-testid="row" style={{ overflowX: "auto" }}>
        {card()}
      </div>,
    );
    const row = screen.getByTestId("row");
    Object.defineProperty(row, "scrollWidth", { value: 900 });
    Object.defineProperty(row, "clientWidth", { value: 400 });
    const scrollBy = vi.fn();
    row.scrollBy = scrollBy;
    await rest();
    const panel = screen.getByText("Heat details").parentElement!.parentElement!;
    fireEvent.wheel(panel, { deltaX: 40, deltaY: 2 });
    expect(scrollBy).toHaveBeenCalledWith({ left: 40 });
    fireEvent.wheel(panel, { deltaX: 1, deltaY: 30 });
    expect(scrollBy).toHaveBeenCalledOnce();
    fireEvent.scroll(window);
    await settle();
    expect(screen.queryByText("Heat details")).not.toBeInTheDocument();
  });
});
