import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DesktopShot } from "@ValenceLanding/components/HomePage/components/DesktopShot/DesktopShot";

describe("DesktopShot", () => {
  it("draws what is passed in inside the window instead", () => {
    render(
      <DesktopShot isShown>
        <p>The music page</p>
      </DesktopShot>,
    );

    expect(screen.getByText("The music page")).toBeInTheDocument();
    expect(screen.queryByAltText("The Valence app on a Mac, open on its home page")).toBeNull();
  });
});
