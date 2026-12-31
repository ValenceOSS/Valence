import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { placeAt } from "@ValenceLabs/core/testing/placeAt";
import { steadyAnchor } from "@ValenceLabs/core/components/Dropdown/steadyAnchor";

describe("steadyAnchor", () => {
  it("measures the trigger as it rests, ignoring a press that scales it", () => {
    const trigger = document.createElement("button");
    document.body.append(trigger);
    trigger.style.transform = "matrix(0.5, 0, 0, 0.5, 0, 0)";
    placeAt(trigger, 25, 25, 50, 50);
    const ref = createRef<HTMLElement>();
    ref.current = trigger;
    const rect = steadyAnchor(ref).getBoundingClientRect();
    expect([rect.x, rect.y, rect.width, rect.height]).toEqual([0, 0, 100, 100]);
    expect(steadyAnchor(ref).contextElement).toBe(trigger);
  });

  it("measures a trigger at rest as it is", () => {
    const trigger = document.createElement("button");
    placeAt(trigger, 10, 10, 40, 20);
    const ref = createRef<HTMLElement>();
    ref.current = trigger;
    expect(steadyAnchor(ref).getBoundingClientRect().width).toBe(40);
  });

  it("gives an empty box before there is a trigger", () => {
    const ref = createRef<HTMLElement>();
    expect(steadyAnchor(ref).getBoundingClientRect().width).toBe(0);
    expect(steadyAnchor(ref).contextElement).toBeUndefined();
  });
});
