import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { anAdminOverview } from "@ValenceScreens/testing/anAdminOverview";
import { renderWithAnswers } from "@ValenceScreens/testing/renderWithAnswers";
import { CalendarCard } from "@ValenceScreens/components/AdminArea/components/CalendarCard/CalendarCard";

const saved = vi.hoisted(() => ({
  saveShowsCalendar: vi.fn(() => Promise.resolve(true)),
}));

vi.mock("@ValenceClient/admin/fetchAdmin", () => saved);

describe("CalendarCard", () => {
  it("saves the Calendar as it is switched on", async () => {
    const user = userEvent.setup();

    renderWithAnswers(<CalendarCard overview={anAdminOverview()} />);

    await user.click(screen.getByRole("switch", { name: "Calendar" }));

    expect(saved.saveShowsCalendar).toHaveBeenCalledWith(true);
  });
});
