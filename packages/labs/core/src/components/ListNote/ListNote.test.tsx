import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ListNote } from "@ValenceLabs/core/components/ListNote/ListNote";

describe("ListNote", () => {
  it("says a problem out loud in the error colour", () => {
    render(<ListNote tone="error">That could not be saved.</ListNote>);
    expect(screen.getByRole("alert")).toHaveTextContent("That could not be saved.");
    expect(screen.getByRole("alert")).toHaveClass("text-error");
  });
});
