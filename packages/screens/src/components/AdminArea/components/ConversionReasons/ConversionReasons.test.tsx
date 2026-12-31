import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ConversionReasons } from "@ValenceScreens/components/AdminArea/components/ConversionReasons/ConversionReasons";
import { letItSettle } from "@ValenceScreens/testing/letItSettle";

describe("ConversionReasons", () => {
  it("names why plays were converted", async () => {
    render(<ConversionReasons reasons={[{ code: "AudioCodecNotSupported", plays: 3 }]} />);
    await letItSettle();

    expect(screen.getByText("The device can’t play the sound format")).toBeInTheDocument();
  });

  it("says every play went as the file lies when none was converted", () => {
    render(<ConversionReasons reasons={[]} />);

    expect(screen.getByText("Every play went as the file lies.")).toBeInTheDocument();
  });
});
