import { createWordDot } from './createWordDot';
import type { Trace, WordDot } from './createWordDot';
import type { DottedWordLook } from './DitheredWord.types';
import { sampleWordDots } from './sampleWordDots';

const PITCH = 6;
const REST_RADIUS = 1.3;
const NEAR_RADIUS = 2.7;
const REST_OPACITY = 0.6;
const MEMORY_MS = 900;
const MAX_LAG_MS = 90;

/**
 * Draws a word as a field of dots on a canvas, each its own and each a little behind the pointer,
 * so they swell and brighten in a ripple out from where it passes.
 *
 * @param canvas - Where it draws; its computed font, letter spacing and colour say how. The colour
 *   is read on every draw, the rest again once the page loads, and whenever it resizes or the page's
 *   theme changes.
 * @param readLook - What to spell and whether to hold still, read afresh on each draw.
 * @returns A way to redraw after the look changes, and a way to stop.
 */
const startDottedWord = (canvas: HTMLCanvasElement, readLook: () => DottedWordLook) => {
  const context = canvas.getContext('2d');
  const trail: { at: number; point: { x: number; y: number } | null }[] = [];
  let dots: WordDot[] = [];
  let frame = 0;
  let last = 0;

  const traceAt = (at: number): Trace => {
    for (let index = trail.length - 1; index >= 0; index -= 1) {
      const mark = trail[index];

      if (mark !== undefined && mark.at <= at) {
        return mark.point === null ? null : { at: mark.at, ...mark.point };
      }
    }

    return null;
  };

  const remember = (point: { x: number; y: number } | null) => {
    const now = performance.now();

    trail.push({ at: now, point });

    while (trail.length > 2 && (trail[1]?.at ?? now) < now - MEMORY_MS) {
      trail.shift();
    }
  };

  const draw = (now: number) => {
    frame = 0;

    if (context === null) {
      return;
    }

    const { isStill } = readLook();
    const elapsed = last === 0 ? 16 : Math.min(48, now - last);
    const ratio = canvas.width / Math.max(1, canvas.clientWidth);
    let isMoving = (trail.at(-1)?.at ?? 0) > now - MEMORY_MS;

    last = now;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    context.fillStyle = getComputedStyle(canvas).color;

    for (const dot of dots) {
      if (dot.step(now, elapsed, traceAt, isStill)) {
        isMoving = true;
      }

      const level = Math.max(0, Math.min(1.15, dot.level));
      const radius =
        (REST_RADIUS + (NEAR_RADIUS - REST_RADIUS) * level) * (0.55 + 0.45 * dot.shade);

      context.globalAlpha = Math.min(1, (REST_OPACITY + (1 - REST_OPACITY) * level) * dot.shade);
      context.beginPath();
      context.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
      context.fill();
    }

    if (isMoving && !isStill) {
      frame = requestAnimationFrame(draw);
    } else {
      last = 0;
    }
  };

  const wake = () => {
    if (frame === 0) {
      frame = requestAnimationFrame(draw);
    }
  };

  const resample = () => {
    const ratio = window.devicePixelRatio || 1;

    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    dots = sampleWordDots(canvas, readLook().word, PITCH).map((place, at) =>
      createWordDot(place, ((at * 7919) % 97) * (MAX_LAG_MS / 97)),
    );
    wake();
  };

  const onMove = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();

    remember({ x: event.clientX - box.left, y: event.clientY - box.top });
    wake();
  };

  const onLeave = () => {
    remember(null);
    wake();
  };

  const watcher = new ResizeObserver(resample);
  const themeWatcher = new MutationObserver(resample);

  watcher.observe(canvas);
  themeWatcher.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'class'],
  });
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  if ('fonts' in document) {
    void document.fonts.ready.then(resample);
  }
  window.addEventListener('load', resample);

  return {
    redraw: resample,
    stop: () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      themeWatcher.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('load', resample);
    },
  };
};

export { startDottedWord };
