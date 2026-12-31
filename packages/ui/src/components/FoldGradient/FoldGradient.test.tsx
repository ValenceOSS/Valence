import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ShaderMountProps } from "@paper-design/shaders-react";
import { FoldGradient } from "@ValenceUI/FoldGradient";

const graphics = vi.hoisted(() => ({ canDraw: true }));

vi.mock("@ValenceUI/canDrawShaders", () => ({ canDrawShaders: () => graphics.canDraw }));

const asNumberAttribute = (value: number | undefined): string =>
  typeof value === "number" ? value.toString() : "";

vi.mock("@paper-design/shaders-react", () => ({
  ShaderMount: (props: ShaderMountProps) => (
    <div
      data-testid="shader-mount"
      data-color-count={asNumberAttribute(
        typeof props.uniforms.u_ncols === "number" ? props.uniforms.u_ncols : undefined,
      )}
      data-speed={asNumberAttribute(props.speed)}
      data-max-pixels={asNumberAttribute(props.maxPixelCount)}
      className={props.className}
    />
  ),
}));

describe("FoldGradient", () => {
  it("draws nothing where the browser cannot draw shaders", () => {
    graphics.canDraw = false;

    render(<FoldGradient />);

    expect(screen.queryByTestId("shader-mount")).not.toBeInTheDocument();

    graphics.canDraw = true;
  });
});
