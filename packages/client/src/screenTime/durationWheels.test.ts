import { describe, expect, it } from "vitest";
import { durationWheels } from "@ValenceClient/screenTime/durationWheels";

describe("durationWheels", () => {
  it("splits a length into hours and the minutes past them", () => {
    expect(durationWheels(95, 12)).toMatchObject({ hours: 1, over: 35, step: 5 });
  });

  it("offers every hour from none to the most", () => {
    expect(durationWheels(60, 3).hourChoices).toEqual([0, 1, 2, 3]);
  });

  it("offers every five minutes in an hour between none and the most", () => {
    expect(durationWheels(90, 12).minuteChoices).toEqual([
      0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55,
    ]);
  });

  it("offers no 0 min beside 0 h, so it never comes to nothing", () => {
    expect(durationWheels(20, 12).minuteChoices[0]).toBe(5);
  });

  it("offers only 0 min beside the most hours, so it never runs past them", () => {
    expect(durationWheels(720, 12).minuteChoices).toEqual([0]);
  });

  it("keeps a length between five minutes and the most hours", () => {
    const { kept } = durationWheels(60, 12);

    expect(kept(0)).toBe(5);
    expect(kept(-20)).toBe(5);
    expect(kept(95)).toBe(95);
    expect(kept(800)).toBe(720);
  });
});
