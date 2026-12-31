import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { BarList } from "@ValenceScreens/components/BarList/BarList";
import { letItSettle } from "@ValenceScreens/testing/letItSettle";

const items = [
  { id: "a", label: "Alex", value: 10, detail: "4 hours" },
  { id: "b", label: "Sam", value: 5 },
];

describe("BarList", () => {
  it("names each row with its figure and a bar against the biggest", async () => {
    render(
      <BarList
        items={items}
        label="Most active"
        heading="Profile"
        valueHeading="Plays"
        emptyMessage="None"
      />,
    );
    await letItSettle();

    expect(screen.getByText("Alex")).toBeInTheDocument();
    expect(screen.getByText("4 hours")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Sam" })).toHaveAttribute("aria-valuemax", "10");
  });

  it("tells which row was pressed and marks the chosen ones", async () => {
    const onChoose = vi.fn();

    render(
      <BarList
        items={items}
        label="Most active"
        heading="Profile"
        valueHeading="Plays"
        emptyMessage="None"
        chosen={new Set(["b"])}
        onChoose={onChoose}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: /Alex/u }));

    expect(onChoose).toHaveBeenCalledWith("a");
    expect(screen.getByRole("button", { name: /Sam/u })).toHaveAttribute("aria-pressed", "true");
  });
});
