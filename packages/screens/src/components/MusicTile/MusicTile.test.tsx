import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MusicTile } from "@ValenceScreens/components/MusicTile/MusicTile";

describe("MusicTile", () => {
  it("says when the pointer or focus reaches it and leaves it, but not when focus moves within it", async () => {
    const onPointingAt = vi.fn();
    const onPointingAway = vi.fn();

    render(
      <>
        <MusicTile
          title="Even In Arcadia"
          detail="Sleep Token"
          artwork={null}
          onOpen={vi.fn()}
          onPlay={vi.fn()}
          onPointingAt={onPointingAt}
          onPointingAway={onPointingAway}
        />
        <span tabIndex={0}>elsewhere</span>
      </>,
    );

    await userEvent.hover(screen.getByRole("button", { name: "Even In ArcadiaSleep Token" }));
    expect(onPointingAt).toHaveBeenCalledTimes(1);

    await userEvent.unhover(screen.getByRole("button", { name: "Even In ArcadiaSleep Token" }));
    expect(onPointingAway).toHaveBeenCalledTimes(1);

    await userEvent.tab();
    expect(onPointingAt).toHaveBeenCalledTimes(2);

    await userEvent.tab();
    expect(onPointingAway).toHaveBeenCalledTimes(1);

    await userEvent.tab();
    expect(onPointingAway).toHaveBeenCalledTimes(2);
  });

  it("writes nothing beneath a card that names itself, though a screen reader still hears it", () => {
    render(
      <MusicTile
        title="Pop Workout"
        isCaptionShown={false}
        detail="Dua Lipa"
        artwork={<span />}
        onOpen={() => undefined}
      />,
    );

    expect(screen.getByText("Pop Workout").parentElement).toHaveClass("sr-only");
  });
});
