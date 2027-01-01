import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";
import { failOnConsole } from "@valence/core/src/testing/failOnConsole";
import "@valence/ui/src/testing/stubCanvas";
import "@valence/ui/src/testing/stubChartLayout";
import { MotionGlobalConfig } from "motion/react";

class LayoutlessResizeObserver implements ResizeObserver {
  observe(): void {
    return undefined;
  }

  unobserve(): void {
    return undefined;
  }

  disconnect(): void {
    return undefined;
  }
}

if (!("ResizeObserver" in globalThis)) {
  globalThis.ResizeObserver = LayoutlessResizeObserver;
}

if (!("getAnimations" in Element.prototype)) {
  Object.defineProperty(Element.prototype, "getAnimations", {
    configurable: true,
    writable: true,
    value: () => [],
  });
}

MotionGlobalConfig.skipAnimations = true;

afterEach(cleanup);

failOnConsole({ beforeEach, afterEach }, console);
