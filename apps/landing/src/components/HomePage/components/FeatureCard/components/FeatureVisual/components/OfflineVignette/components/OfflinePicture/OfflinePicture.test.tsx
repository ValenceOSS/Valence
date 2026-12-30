import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OfflinePicture } from "./OfflinePicture";

describe("OfflinePicture", () => {
  it("says the chosen size fits on this device", () => {
    render(<OfflinePicture chosen="720p" />);

    expect(screen.getByText(/and this device has/u)).toBeInTheDocument();
  });
});
