import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Section } from "@ValenceLabs/core/components/Section/Section";

describe("Section", () => {
  it("is a part named by its heading, with its actions", () => {
    render(
      <Section title="Libraries" actions={<button type="button">Add</button>}>
        Films
      </Section>,
    );
    expect(screen.getByRole("region", { name: "Libraries" })).toHaveTextContent("Films");
    expect(screen.getByRole("heading", { name: "Libraries" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
  });
});
