import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NetworkInfo } from "@ValenceScreens/components/AdminArea/components/NetworkInfo/NetworkInfo";

describe("NetworkInfo", () => {
  it("writes a dash, never zero, where the counters could not be read", () => {
    render(<NetworkInfo network={null} streamedBytesPerSecond={1_024} />);

    expect(screen.getAllByText("—")).toHaveLength(3);
    expect(
      screen.getByText("This machine's network counters could not be read."),
    ).toBeInTheDocument();
  });
});
