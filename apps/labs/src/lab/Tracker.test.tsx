import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Tracker } from "@ValenceLabsSite/lab/Tracker";

const items = [
  { group: "Inputs", name: "Button", slug: "button", replaces: "Button", status: "complete" },
  { group: "Inputs", name: "Select", slug: "select", replaces: "Select", status: "todo" },
];

describe("Tracker", () => {
  it("says how much is done, group by group", () => {
    render(<Tracker items={items} />);
    expect(screen.getByRole("img", { name: "1 of 2 complete" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Inputs" })).toBeInTheDocument();
  });
});
