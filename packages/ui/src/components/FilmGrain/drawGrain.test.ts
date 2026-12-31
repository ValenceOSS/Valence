import { afterEach, describe, expect, it, vi } from "vitest";
import { drawGrain } from "@ValenceUI/drawGrain";

describe("drawGrain", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("draws nothing where the browser gives no way to paint", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    expect(drawGrain()).toBeNull();
  });
});
