import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DurationMenus } from "@ValenceScreens/components/ScreenTimeIsUp/components/DurationMenus/DurationMenus";

const draw = (minutes: number) => {
  const onChange = vi.fn();

  render(<DurationMenus minutes={minutes} mostHours={12} onChange={onChange} />);

  return { onChange, actor: userEvent.setup({ delay: null }) };
};

describe("DurationMenus", () => {
  it("shows the length as hours and minutes", () => {
    draw(95);

    expect(screen.getByRole("combobox", { name: "Hours" })).toHaveTextContent("1 h");
    expect(screen.getByRole("combobox", { name: "Minutes" })).toHaveTextContent("35 min");
  });

  it("keeps the minutes when the hours change", async () => {
    const { onChange, actor } = draw(95);

    await actor.click(screen.getByRole("combobox", { name: "Hours" }));
    await actor.click(await screen.findByRole("option", { name: "3 h" }));

    expect(onChange).toHaveBeenCalledWith(215);
  });

  it("keeps the hours when the minutes change", async () => {
    const { onChange, actor } = draw(95);

    await actor.click(screen.getByRole("combobox", { name: "Minutes" }));
    await actor.click(await screen.findByRole("option", { name: "50 min" }));

    expect(onChange).toHaveBeenCalledWith(110);
  });

  it("offers only nought minutes beside the most hours", async () => {
    const { actor } = draw(12 * 60);

    await actor.click(screen.getByRole("combobox", { name: "Minutes" }));

    expect(await screen.findAllByRole("option")).toHaveLength(1);
  });
});
