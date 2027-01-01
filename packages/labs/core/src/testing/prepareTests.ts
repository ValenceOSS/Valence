import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";
import { failOnConsole } from "@ValenceCore/testing/failOnConsole";
import { NothingIntersects } from "@ValenceLabs/core/testing/NothingIntersects";
import { NothingResizes } from "@ValenceLabs/core/testing/NothingResizes";
import { StillAnimation } from "@ValenceLabs/core/testing/StillAnimation";

/**
 * Gives jsdom the browser parts the components reach for and it lacks, clears the page after each
 * test, and fails any test that writes to `console.error` or `console.warn`.
 *
 * @param expected - Patterns for lines a package knows it prints and cannot stop.
 */
const prepareTests = (expected: readonly RegExp[] = []): void => {
  if (!("ResizeObserver" in globalThis)) globalThis.ResizeObserver = NothingResizes;
  if (!("IntersectionObserver" in globalThis)) globalThis.IntersectionObserver = NothingIntersects;
  if (typeof HTMLImageElement.prototype.decode !== "function")
    HTMLImageElement.prototype.decode = () => Promise.resolve();
  if (typeof Range.prototype.getClientRects !== "function") {
    Range.prototype.getClientRects = () => document.body.getClientRects();
    Range.prototype.getBoundingClientRect = () => document.body.getBoundingClientRect();
  }
  if (typeof Element.prototype.scrollIntoView !== "function")
    Element.prototype.scrollIntoView = (): void => undefined;
  if (typeof Element.prototype.hasPointerCapture !== "function") {
    Element.prototype.hasPointerCapture = () => false;
    Element.prototype.setPointerCapture = () => undefined;
    Element.prototype.releasePointerCapture = () => undefined;
  }
  if (typeof window.matchMedia !== "function") {
    window.matchMedia = (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    });
  }
  if (typeof Element.prototype.animate !== "function") {
    Element.prototype.animate = (keyframes, options) =>
      new StillAnimation(Array.isArray(keyframes) ? keyframes : [], options);
    Element.prototype.getAnimations = () => [];
  }
  HTMLCanvasElement.prototype.getContext = () => null;
  Object.defineProperty(window, "scrollTo", {
    configurable: true,
    writable: true,
    value: () => undefined,
  });
  afterEach(cleanup);
  failOnConsole({ beforeEach, afterEach }, console, expected);
};

export { prepareTests };
