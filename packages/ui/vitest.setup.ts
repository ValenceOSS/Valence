import { createElement } from 'react';
import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { failOnConsole } from '@valence/core/src/testing/failOnConsole';
import { tidyAfterATest } from './src/testing/tidyAfterATest';
import { MotionGlobalConfig } from 'motion/react';
import { quietLateRenderWarnings } from './src/testing/quietLateRenderWarnings';
import './src/testing/stubLayout';
import './src/testing/stubChartLayout';
import './src/testing/stubCanvas';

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

/**
 * Gives elements the pointer-capture methods, on a jsdom that has none.
 *
 * A control that tracks a drag captures the pointer so that leaving its bounds does not drop the
 * gesture. jsdom implements no part of that, so a slider merely being dragged throws — which is a
 * test failing for the absence of a pointer rather than for anything the component did.
 */
const answerPointerCapture = (): void => {
  if (typeof Element === 'undefined' || typeof Element.prototype.hasPointerCapture === 'function') {
    return;
  }

  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.setPointerCapture = () => undefined;
  Element.prototype.releasePointerCapture = () => undefined;
};

answerPointerCapture();

class AlwaysInView implements IntersectionObserver {
  readonly root = null;

  readonly rootMargin = '0px';

  readonly thresholds = [0];

  private readonly report: IntersectionObserverCallback;

  constructor(report: IntersectionObserverCallback) {
    this.report = report;
  }

  observe(target: Element): void {
    const bounds = target.getBoundingClientRect();

    this.report(
      [
        {
          target,
          isIntersecting: true,
          intersectionRatio: 1,
          boundingClientRect: bounds,
          intersectionRect: bounds,
          rootBounds: null,
          time: 0,
        },
      ],
      this,
    );
  }

  unobserve(): void {
    return undefined;
  }

  disconnect(): void {
    return undefined;
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

if (!('IntersectionObserver' in globalThis)) {
  globalThis.IntersectionObserver = AlwaysInView;
}

if (!('ResizeObserver' in globalThis)) {
  globalThis.ResizeObserver = LayoutlessResizeObserver;
}

if (!('scrollIntoView' in Element.prototype)) {
  Element.prototype.scrollIntoView = (): void => undefined;
}

MotionGlobalConfig.skipAnimations = true;

if (!('PointerEvent' in globalThis)) {
  Object.defineProperty(globalThis, 'PointerEvent', {
    configurable: true,
    value: MouseEvent,
  });
}

vi.mock('@paper-design/shaders-react', () => ({
  ShaderMount: ({ className, maxPixelCount }: { className?: string; maxPixelCount?: number }) =>
    createElement('div', {
      'data-testid': 'shader-mount',
      'data-max-pixels': maxPixelCount,
      className,
    }),
}));

afterEach(tidyAfterATest);

quietLateRenderWarnings(console);

failOnConsole({ beforeEach, afterEach }, console, [/not wrapped in act\(/]);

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
