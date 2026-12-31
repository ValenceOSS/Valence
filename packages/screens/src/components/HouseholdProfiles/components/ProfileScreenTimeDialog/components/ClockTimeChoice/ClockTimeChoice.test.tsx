import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { clockTimeOf } from "@ValenceClient/screenTime/clockTimeOf";
import { ClockTimeChoice } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileScreenTimeDialog/components/ClockTimeChoice/ClockTimeChoice";

describe("ClockTimeChoice", () => {
  it("offers every half hour of the day", async () => {
    const actor = userEvent.setup();

    render(<ClockTimeChoice label="Bedtime starts" value={1200} onChange={vi.fn()} />);

    await actor.click(screen.getByRole("combobox", { name: "Bedtime starts" }));

    expect(await screen.findAllByRole("option")).toHaveLength(48);
  });

  it("keeps a time off the half hour in its place", async () => {
    const actor = userEvent.setup();

    render(<ClockTimeChoice label="Bedtime starts" value={1205} onChange={vi.fn()} />);

    await actor.click(screen.getByRole("combobox", { name: "Bedtime starts" }));

    const times = (await screen.findAllByRole("option")).map((option) => option.textContent);

    expect(times).toHaveLength(49);
    expect(times.indexOf(clockTimeOf(1205))).toBe(times.indexOf(clockTimeOf(1200)) + 1);
  });

  it("says which minute of the day was chosen", async () => {
    const onChange = vi.fn();
    const actor = userEvent.setup();

    render(<ClockTimeChoice label="Bedtime starts" value={1200} onChange={onChange} />);

    await actor.click(screen.getByRole("combobox", { name: "Bedtime starts" }));
    await actor.click(await screen.findByRole("option", { name: clockTimeOf(1290) }));

    expect(onChange).toHaveBeenCalledWith(1290);
  });
});
