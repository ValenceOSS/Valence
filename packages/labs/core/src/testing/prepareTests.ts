import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { StillAnimation } from './StillAnimation';

class NothingResizes implements ResizeObserver {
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

/** Gives jsdom the browser parts the components reach for and it lacks, and clears the page after each test. */
const prepareTests = (): void => {
  if (!('ResizeObserver' in globalThis)) globalThis.ResizeObserver = NothingResizes;
  if (typeof Element.prototype.scrollIntoView !== 'function')
    Element.prototype.scrollIntoView = (): void => undefined;
  if (typeof Element.prototype.hasPointerCapture !== 'function') {
    Element.prototype.hasPointerCapture = () => false;
    Element.prototype.setPointerCapture = () => undefined;
    Element.prototype.releasePointerCapture = () => undefined;
  }
  if (typeof window.matchMedia !== 'function') {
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
  if (typeof Element.prototype.animate !== 'function') {
    Element.prototype.animate = (keyframes, options) =>
      new StillAnimation(Array.isArray(keyframes) ? keyframes : [], options);
    Element.prototype.getAnimations = () => [];
  }
  HTMLCanvasElement.prototype.getContext = () => null;
  afterEach(cleanup);
};

export { prepareTests };
