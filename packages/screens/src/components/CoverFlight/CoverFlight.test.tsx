import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  endCoverFlight,
  keepCoverOrigin,
  readCoverFlight,
  takeOffCover,
} from "@ValenceScreens/music/coverFlight";
import { CoverFlight } from "@ValenceScreens/components/CoverFlight/CoverFlight";

afterEach(() => {
  const flight = readCoverFlight();

  if (flight !== null) {
    endCoverFlight(flight.id);
  }

  keepCoverOrigin("editors:a", null);
});

describe("CoverFlight", () => {
  it("draws the cover flying", () => {
    render(<CoverFlight />);

    keepCoverOrigin("editors:a", document.createElement("span"));
    act(() => {
      takeOffCover("editors:a", <span>Flying</span>);
    });

    expect(screen.getByText("Flying")).toBeInTheDocument();
  });

  it("ends the flight as soon as the page is scrolled", () => {
    render(<CoverFlight />);

    keepCoverOrigin("editors:a", document.createElement("span"));
    act(() => {
      takeOffCover("editors:a", <span>Flying</span>);
    });
    act(() => {
      window.dispatchEvent(new WheelEvent("wheel", { deltaY: 40 }));
    });

    expect(screen.queryByText("Flying")).not.toBeInTheDocument();
  });
});
