import { afterEach, describe, expect, it } from "vitest";
import {
  endCoverFlight,
  keepCoverOrigin,
  landCover,
  leaveCover,
  readCoverFlight,
  takeOffCover,
} from "@ValenceScreens/music/coverFlight";

const placed = (x: number, y: number, size: number): HTMLElement => {
  const element = document.createElement("span");

  element.getBoundingClientRect = () => DOMRect.fromRect({ x, y, width: size, height: size });

  return element;
};

afterEach(() => {
  const flight = readCoverFlight();

  if (flight !== null) {
    endCoverFlight(flight.id);
  }

  keepCoverOrigin("editors:a", null);
});

describe("coverFlight", () => {
  it("takes off from the card the cover was drawn on", () => {
    keepCoverOrigin("editors:a", placed(10, 20, 100));
    takeOffCover("editors:a", "cover");

    expect(readCoverFlight()?.from).toEqual({ x: 10, y: 20, width: 100, height: 100 });
    expect(readCoverFlight()?.to).toBeNull();
  });

  it("does not take off from a card it never saw", () => {
    takeOffCover("editors:gone", "cover");

    expect(readCoverFlight()).toBeNull();
  });

  it("waits in the middle, then lands under a name the waiting place joined to it", () => {
    keepCoverOrigin("editors:a", placed(10, 20, 100));
    takeOffCover("editors:a", "cover");

    landCover(["editors:a", "playlist:p1"], placed(300, 200, 224), false);

    expect(readCoverFlight()?.to).toEqual({ x: 300, y: 200, width: 224, height: 224 });
    expect(readCoverFlight()?.isLanding).toBe(false);

    leaveCover(["editors:a", "playlist:p1"]);
    landCover(["playlist:p1"], placed(40, 60, 320), true);

    expect(readCoverFlight()?.to).toEqual({ x: 40, y: 60, width: 320, height: 320 });
    expect(readCoverFlight()?.isLanding).toBe(true);
  });

  it("ignores a place that does not take this cover", () => {
    keepCoverOrigin("editors:a", placed(10, 20, 100));
    takeOffCover("editors:a", "cover");

    landCover(["playlist:other"], placed(300, 200, 224), true);

    expect(readCoverFlight()?.to).toBeNull();
  });
});
