import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatStrip } from "@ValenceUI/StatStrip";

const ITEMS = [
  { id: "events", label: "Events", value: "1,204" },
  { id: "errors", label: "Errors", value: "24", isAlarming: true, detail: "Since yesterday" },
  { id: "trend", label: "Warnings", value: "3", history: <span>a history</span> },
];

describe("StatStrip", () => {
  it("draws an alarming figure in the colour of danger, and no other", () => {
    render(<StatStrip label="How the log stands" items={ITEMS} />);

    expect(screen.getByText("24")).toHaveClass("text-danger");
    expect(screen.getByText("1,204")).not.toHaveClass("text-danger");
  });
});
