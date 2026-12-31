import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { PictureCanvas } from "@ValenceLabs/core/components/PictureCanvas/PictureCanvas";

describe("PictureCanvas", () => {
  it("stays out of sight while nothing is being drawn on it", () => {
    const canvasRef = createRef<HTMLCanvasElement>();

    render(<PictureCanvas canvasRef={canvasRef} isShown={false} />);

    expect(canvasRef.current).toHaveClass("hidden");
    expect(canvasRef.current).toHaveAttribute("aria-hidden", "true");
  });
});
