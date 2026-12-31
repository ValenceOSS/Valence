import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { TextArea } from "@ValenceLabs/core/components/TextArea/TextArea";

describe("TextArea", () => {
  it("takes several lines", async () => {
    render(<TextArea aria-label="Synopsis" />);
    await userEvent.type(screen.getByRole("textbox", { name: "Synopsis" }), "One{enter}Two");
    expect(screen.getByRole("textbox", { name: "Synopsis" })).toHaveValue("One\nTwo");
  });

  it("counts toward its limit and marks going over", async () => {
    render(<TextArea aria-label="Bio" limit={5} />);
    const box = screen.getByRole("textbox", { name: "Bio" });
    await userEvent.type(box, "Too long");
    expect(box).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("8 of 5")).toBeInTheDocument();
  });
});
