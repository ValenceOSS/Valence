import { describe, expect, it } from "vitest";
import "@ValenceUI/stubChartLayout";

describe("stubChartLayout", () => {
  it("gives a responsive chart a box to draw in, where nothing else is laid out", () => {
    const chart = document.createElement("div");

    chart.className = "recharts-responsive-container";

    expect(chart.getBoundingClientRect()).toMatchObject({ width: 480, height: 240 });
  });

  it("leaves every other element measuring as nothing", () => {
    const box = document.createElement("div");

    expect(box.getBoundingClientRect()).toMatchObject({ width: 0, height: 0 });
  });
});
