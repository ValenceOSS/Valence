import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MediaPoster } from "./MediaPoster";

describe("MediaPoster", () => {
  it("says there is no artwork where there is none", () => {
    render(<MediaPoster src={null} />);

    expect(screen.getByLabelText("No artwork")).toBeInTheDocument();
  });
});
