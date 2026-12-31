import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ListGroup } from "@ValenceLabs/core/components/ListGroup/ListGroup";

describe("ListGroup", () => {
  it("names its fields as one group", () => {
    render(
      <ListGroup title="Quiet hours">
        <input aria-label="From" />
        <input aria-label="To" />
      </ListGroup>,
    );
    expect(screen.getByRole("group", { name: "Quiet hours" })).toContainElement(
      screen.getByLabelText("To"),
    );
  });
});
