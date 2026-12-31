import { describe, expect, it } from "vitest";
import { calendarDayArrival } from "@ValenceScreens/calendar/calendarDayArrival";

describe("calendarDayArrival", () => {
  it("simply shows the day for somebody who asked for less motion", () => {
    const arrival = calendarDayArrival(0.2, true);

    expect(arrival.initial).toBe(false);
    expect(arrival.animate).toEqual({ opacity: 1, y: 0, scale: 1 });
    expect(arrival.transition).toBeUndefined();
  });
});
