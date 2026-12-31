import { useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { CoverFlightState, CoverRect } from "@ValenceScreens/music/coverFlight.types";

const origins = new Map<string, HTMLElement>();

const listeners = new Set<() => void>();

let flight: CoverFlightState | null = null;

let flights = 0;

/**
 * Tells everything watching the flight that it has changed.
 */
const tell = (): void => {
  for (const listener of listeners) {
    listener();
  }
};

/**
 * Where an element is on screen.
 *
 * @param element - The element.
 * @returns Its place and size.
 */
const rectOf = (element: Element): CoverRect => {
  const { x, y, width, height } = element.getBoundingClientRect();

  return { x, y, width, height };
};

/**
 * Whether two places on screen are, to the eye, the same.
 *
 * @param left - One place.
 * @param right - The other, or nothing.
 * @returns Whether they match within half a pixel.
 */
const isSameRect = (left: CoverRect, right: CoverRect | null): boolean =>
  right !== null &&
  Math.abs(left.x - right.x) < 0.5 &&
  Math.abs(left.y - right.y) < 0.5 &&
  Math.abs(left.width - right.width) < 0.5 &&
  Math.abs(left.height - right.height) < 0.5;

/**
 * Remembers where a cover a flight may take off from is drawn, or forgets it once it is gone.
 *
 * @param name - The name the cover travels as.
 * @param element - Where it is drawn, or nothing once it is not.
 */
const keepCoverOrigin = (name: string, element: HTMLElement | null): void => {
  if (element === null) {
    origins.delete(name);
  } else {
    origins.set(name, element);
  }
};

/**
 * Lifts a cover off the card it is drawn on, to fly to wherever the page it opens draws it.
 *
 * @param name - The name the cover travels as.
 * @param cover - The cover, drawn as it flies.
 */
const takeOffCover = (name: string, cover: ReactNode): void => {
  const origin = origins.get(name);

  if (origin === undefined) {
    return;
  }

  flights += 1;
  flight = {
    id: flights,
    names: new Set([name]),
    from: rectOf(origin),
    to: null,
    cover,
    isLanding: false,
  };
  tell();
};

/**
 * Gives the flight somewhere to fly to: a place to wait while the page is read, or where the
 * cover lands for good.
 *
 * @param names - The names the place takes the cover under, joined to the flight's own.
 * @param element - The place.
 * @param isFinal - Whether the cover lands there for good.
 */
const landCover = (names: readonly string[], element: Element, isFinal: boolean): void => {
  const current = flight;

  if (current === null || !names.some((name) => current.names.has(name))) {
    return;
  }

  const to = rectOf(element);

  if (isSameRect(to, current.to) && current.isLanding === isFinal) {
    return;
  }

  flight = { ...current, names: new Set([...current.names, ...names]), to, isLanding: isFinal };
  tell();
};

/**
 * Takes away the place the flight was flying to, where it is still flying to it.
 *
 * @param names - The names the place took the cover under.
 */
const leaveCover = (names: readonly string[]): void => {
  const current = flight;

  if (current === null || !names.some((name) => current.names.has(name))) {
    return;
  }

  flight = { ...current, to: null, isLanding: false };
  tell();
};

/**
 * Ends a flight, so the cover shows where it landed.
 *
 * @param id - The flight.
 */
const endCoverFlight = (id: number): void => {
  if (flight?.id === id) {
    flight = null;
    tell();
  }
};

/**
 * The flight as it stands.
 *
 * @returns The flight, or nothing.
 */
const readCoverFlight = (): CoverFlightState | null => flight;

/**
 * Listens for the flight changing.
 *
 * @param listener - Told each time it does.
 * @returns A way to stop listening.
 */
const watchCoverFlight = (listener: () => void): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

/**
 * The cover flying between pages, if one is.
 *
 * @returns The flight, or nothing.
 */
const useCoverFlight = (): CoverFlightState | null =>
  useSyncExternalStore(watchCoverFlight, readCoverFlight, readCoverFlight);

export {
  endCoverFlight,
  keepCoverOrigin,
  landCover,
  leaveCover,
  readCoverFlight,
  takeOffCover,
  useCoverFlight,
};
