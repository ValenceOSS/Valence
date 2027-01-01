import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { FoldGradientProps } from "@ValenceUI/FoldGradient.types";
import { TIDE } from "@ValenceUI/tokens/TIDE";
import { TideGround } from "@ValenceUI/TideGround";

const look = vi.hoisted((): { theme: "light" | "dark"; isStill: boolean } => ({
  theme: "dark",
  isStill: false,
}));

vi.mock("@ValenceUI/TideGround/useSiteTheme", () => ({ useSiteTheme: () => look.theme }));

vi.mock("motion/react", () => ({ useReducedMotionConfig: () => look.isStill }));

vi.mock("@ValenceUI/FoldGradient", () => ({
  FoldGradient: (props: FoldGradientProps) => (
    <div
      data-testid="fold"
      data-colours={(props.colors ?? []).join(",")}
      data-ground={props.bgColor}
      data-speed={String(props.speed)}
    />
  ),
}));

describe("TideGround", () => {
  it("lights up out of near black in dark mode", () => {
    look.theme = "dark";

    render(<TideGround />);

    expect(screen.getByTestId("fold")).toHaveAttribute("data-colours", TIDE.dark.colors.join(","));
    expect(screen.getByTestId("fold")).toHaveAttribute("data-ground", TIDE.dark.bgColor);
  });

  it("lays its strips over white in light mode", () => {
    look.theme = "light";

    render(<TideGround />);

    expect(screen.getByTestId("fold")).toHaveAttribute("data-ground", TIDE.light.bgColor);
  });

  it("holds still for whoever asked for stillness", () => {
    look.isStill = true;

    render(<TideGround />);

    expect(screen.getByTestId("fold")).toHaveAttribute("data-speed", "0");
  });
});
