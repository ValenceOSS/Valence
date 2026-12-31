import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CalendarFilters } from "@ValenceScreens/components/CalendarPage/components/CalendarFilters/CalendarFilters";

const EVERYTHING = { kinds: "all", from: "all", who: "mine" } as const;

describe("CalendarFilters", () => {
  it("offers everyone’s requests only to somebody who may see them", async () => {
    const onChoose = vi.fn();
    const { rerender } = render(
      <CalendarFilters choice={EVERYTHING} maySeeEveryone={false} onChoose={onChoose} />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Filter calendar" }));
    expect(screen.queryByRole("menuitemradio", { name: "Everyone" })).toBeNull();
    rerender(<CalendarFilters choice={EVERYTHING} maySeeEveryone onChoose={onChoose} />);
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "Everyone" }));
    expect(onChoose).toHaveBeenCalledWith({ ...EVERYTHING, who: "everyone" });
  });
});
