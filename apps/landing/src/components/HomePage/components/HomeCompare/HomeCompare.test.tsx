import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { HomeCompare } from "@ValenceLanding/components/HomePage/components/HomeCompare/HomeCompare";

describe("HomeCompare", () => {
  it("says in words what each mark means, for a screen with nothing to hover with", () => {
    render(<HomeCompare />);

    const key = within(screen.getByRole("list"));

    for (const said of [
      "Built in",
      "Partly, paid or through a plugin",
      "Not implemented",
      "Not documented",
    ]) {
      expect(key.getByText(said)).toBeInTheDocument();
    }
  });

  it("opens a group of features when its heading is pressed", async () => {
    render(<HomeCompare />);

    const heading = screen.getByRole("button", { name: "What it plays" });

    expect(heading).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(heading);

    expect(heading).toHaveAttribute("aria-expanded", "true");
  });
});
