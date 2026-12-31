import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FormField } from "@ValenceUI/FormField";

describe("FormField", () => {
  it("names the question as a heading, so a screen reader can walk a form by its questions", () => {
    render(
      <FormField label="Libraries">
        <input aria-label="Libraries" />
      </FormField>,
    );

    expect(screen.getByRole("heading", { name: "Libraries" })).toBeInTheDocument();
  });
});
