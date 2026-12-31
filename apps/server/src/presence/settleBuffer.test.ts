import { describe, expect, it } from "vitest";
import { settleBuffer } from "@ValenceServer/presence/settleBuffer";

const at = (positionSeconds: number, bufferedAheadSeconds: number) => ({
  positionSeconds,
  durationSeconds: 7200,
  bufferedAheadSeconds,
  presentedWidth: 3840,
  presentedHeight: 2160,
});

describe("settleBuffer", () => {
  it("takes a reading that says something is buffered as it is", () => {
    expect(settleBuffer(at(600, 10), at(601, 4), 1000)).toEqual(at(601, 4));
  });

  it("stands in what is left while the film plays on through a reading of nothing", () => {
    expect(settleBuffer(at(600, 10), at(601, 0), 1000)).toEqual(at(601, 9));
  });

  it("runs down to nothing where the player goes on saying so", () => {
    let reading = at(600, 2.5);

    for (const position of [601, 602, 603]) {
      reading = settleBuffer(reading, at(position, 0), 1000);
    }

    expect(reading).toEqual(at(603, 0));
  });

  it.each([
    ["a film that has stopped", 600],
    ["a film moved back", 500],
    ["a film moved on", 608],
  ])("believes nothing is buffered in %s", (_, position) => {
    expect(settleBuffer(at(600, 10), at(position, 0), 1000)).toEqual(at(position, 0));
  });

  it("follows a film played at twice the speed", () => {
    expect(settleBuffer(at(600, 10), at(602, 0), 1000)).toEqual(at(602, 8));
  });

  it("believes the first reading", () => {
    expect(settleBuffer(null, at(600, 0), 0)).toEqual(at(600, 0));
  });
});
