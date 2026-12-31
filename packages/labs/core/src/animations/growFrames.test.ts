import { describe, expect, it } from "vitest";
import { placeAt } from "@ValenceLabs/core/testing/placeAt";
import { growFrames } from "@ValenceLabs/core/animations/growFrames";

const pair = () => {
  const el = document.createElement("div");
  const trigger = document.createElement("button");
  document.body.append(el, trigger);
  return { el, trigger };
};

describe("growFrames", () => {
  it("unfolds down from the foot of a trigger above it, never over the trigger itself", () => {
    const { el, trigger } = pair();
    placeAt(el, 0, 50, 200, 100);
    placeAt(trigger, 0, 0, 100, 40);
    const frames = growFrames(el, trigger);
    expect(frames).toHaveLength(3);
    expect(String(frames[0]?.transform)).toMatch(/^translate\(0px, -10px\)/u);
    expect(el.style.transformOrigin).toBe("50px -10px");
    expect(frames[2]?.transform).toBe("translate(0px, 0px) scale(1)");
  });

  it("grows up, left and right too", () => {
    const { el, trigger } = pair();
    placeAt(trigger, 300, 300, 100, 40);
    placeAt(el, 300, 100, 200, 100);
    expect(String(growFrames(el, trigger)[0]?.clipPath)).toMatch(/^inset\(\d/u);
    placeAt(el, 410, 300, 200, 100);
    expect(String(growFrames(el, trigger)[0]?.transform)).toMatch(/^translate\(-/u);
    placeAt(el, 0, 300, 200, 100);
    expect(String(growFrames(el, trigger)[0]?.transform)).toMatch(/^translate\(\d/u);
  });

  it("grows over its trigger when it covers it", () => {
    const { el, trigger } = pair();
    placeAt(el, 0, 0, 200, 200);
    placeAt(trigger, 20, 20, 40, 20);
    expect(growFrames(el, trigger)[2]?.transform).toBe("scale(1)");
  });

  it("grows a submenu from the edge of the menu it came from", () => {
    const menu = document.createElement("div");
    menu.className = "dd-popup";
    const { el, trigger } = pair();
    menu.append(trigger);
    document.body.append(menu);
    placeAt(trigger, 0, 0, 100, 30);
    placeAt(el, 100, 0, 150, 200);
    growFrames(el, trigger);
    expect(el.style.transformOrigin).toBe("0px 15px");
  });
});
