import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ColourRail } from "@ValenceScreens/components/ColourRail/ColourRail";
import { letItSettle } from "@ValenceScreens/testing/letItSettle";

describe("ColourRail", () => {
  it("marks the chosen colour however its letters are cased", async () => {
    render(<ColourRail value="#3A8EE8" onChange={vi.fn()} />);
    await letItSettle();

    expect(screen.getByRole("radio", { name: "Blue" })).toBeChecked();
  });
});
