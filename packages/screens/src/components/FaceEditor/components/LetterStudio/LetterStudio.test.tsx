import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LetterStudio } from "@ValenceScreens/components/FaceEditor/components/LetterStudio/LetterStudio";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

describe("LetterStudio", () => {
  it("offers the colours and the gradients, marking a gradient in use", async () => {
    const onGradient = vi.fn();

    render(
      <LetterStudio
        step="frame"
        name="Marques"
        colour="#ff7a59"
        font={PLUS_JAKARTA_SANS_AS_STORED}
        colourTo="#e83a90"
        onGradient={onGradient}
        onColour={vi.fn()}
        onFont={vi.fn()}
      />,
    );

    expect(screen.getByRole("radio", { name: "Flamingo" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Red" })).not.toBeChecked();

    await userEvent.click(screen.getByRole("radio", { name: "Blaze" }));

    expect(onGradient).toHaveBeenCalledWith("#f2c94c", "#e8503a");
  });
});
