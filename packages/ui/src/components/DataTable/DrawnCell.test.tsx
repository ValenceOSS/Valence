import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DrawnCell } from "@ValenceUI/DataTable.DrawnCell";

describe("DrawnCell", () => {
  it("keeps what it drew as the drawing changes", () => {
    const { rerender } = render(<DrawnCell draw={() => <button type="button">one</button>} />);

    const before = screen.getByRole("button");

    rerender(<DrawnCell draw={() => <button type="button">two</button>} />);

    expect(screen.getByRole("button")).toBe(before);
    expect(before).toHaveTextContent("two");
  });
});
