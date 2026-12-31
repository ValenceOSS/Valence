import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";
import { failOnConsole } from "@valence/core/src/testing/failOnConsole";
import { tidyAfterATest } from "./src/testing/tidyAfterATest";
import "@valence/ui/src/testing/stubCanvas";

if (typeof Element !== "undefined" && !("animate" in Element.prototype)) {
  Object.defineProperty(Element.prototype, "animate", {
    configurable: true,
    writable: true,
    value: () => ({
      finished: Promise.resolve(),
      cancel: () => undefined,
      commitStyles: () => undefined,
    }),
  });
  Object.defineProperty(Element.prototype, "getAnimations", {
    configurable: true,
    writable: true,
    value: () => [],
  });
}

afterEach(tidyAfterATest);

failOnConsole({ beforeEach, afterEach }, console);

/**
 * Gives a screen longer to arrive than a second.
 *
 * `findBy` and `waitFor` wait on their own clock rather than the test's, and it defaults to one
 * second, which a loaded machine running everything at once can miss for a screen that is merely
 * slow to render. An element that never arrives still fails, a few seconds later.
 */
const waitLongEnoughForAScreen = (): void => {
  configure({ asyncUtilTimeout: 5_000 });
};

waitLongEnoughForAScreen();
