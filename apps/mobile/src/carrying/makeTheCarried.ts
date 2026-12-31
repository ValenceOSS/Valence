import { howItIsCarried } from "@ValenceMobile/carrying/howItIsCarried";
import { whereIs } from "@ValenceMobile/carrying/whereIs";
import type { ReactNode } from "react";
import type { AnimatedRef } from "react-native-reanimated";
import type {
  ACarriedPlace,
  AFlight,
  TheCarried,
  TheCarriedNow,
} from "@ValenceMobile/carrying/makeTheCarried.types";

const LANDS_WITHIN = 1000;

const HANDED_BACK_WITHIN = 2500;

type ATelling = (
  what: string,
  about: Readonly<Record<string, string | number | boolean | null>>,
) => void;

/**
 * The newest place on screen ready to show a thing, leaving one out, or nothing where there is
 * none.
 *
 * @param tag - What is carried.
 * @param places - Every place on screen.
 * @param leftOut - A place not to choose, the one it was lifted from.
 * @returns The place's number.
 */
const newestFor = (
  tag: string,
  places: ReadonlyMap<number, ACarriedPlace>,
  leftOut: number | null,
): number | null => {
  let newest: number | null = null;

  places.forEach((place, id) => {
    if (place.tag === tag && place.isReady && id !== leftOut && (newest === null || id > newest)) {
      newest = id;
    }
  });

  return newest;
};

/**
 * Decides who draws a thing after a change: where it is flying, the newest place ready for it is
 * where it lands; where it is not, and nothing shows it, the newest place ready for it shows it.
 *
 * @param tag - What is carried.
 * @param holders - Which place shows each thing, changed in place.
 * @param flights - What is being carried, changed in place.
 * @param places - Every place on screen.
 */
const settle = (
  tag: string,
  holders: Map<string, number>,
  flights: Map<string, AFlight>,
  places: ReadonlyMap<number, ACarriedPlace>,
) => {
  const flight = flights.get(tag);

  if (flight === undefined) {
    const shows = holders.has(tag) ? null : newestFor(tag, places, null);

    if (shows !== null) {
      holders.set(tag, shows);
    }

    return;
  }

  if (flight.isLetGo) {
    return;
  }

  const to = newestFor(tag, places, flight.leftFrom);

  if (to !== flight.to) {
    flights.set(tag, {
      ...flight,
      to,
      wasHeaded: flight.wasHeaded || to !== null,
      isLanding: false,
    });
  }
};

/**
 * Keeps track of Valence's mark and of faces as they are carried from one screen to the next, so
 * each is drawn in exactly one place at any moment: by a place on a screen, or by the layer above
 * every screen while it flies, or nowhere before it has arrived anywhere.
 *
 * A screen marks where a thing goes, and the newest place ready for it shows it. Lifting it, in the
 * same moment a screen changes, hides the place it was in and shows a copy in the layer at the very
 * same spot, in one change everything reads together, so there is no moment with neither and none
 * with both. The copy flies to the newest place ready for it and gives the thing back once that
 * place's pictures are drawn, again in one change. One nobody takes fades away after a while, as
 * does one let go of, and one whose place goes away with nowhere else to go goes with it, in the
 * same moment, once every place the change brings has had its say.
 * Lifting a thing still on its way carries it on from wherever it is, leaving the place it was
 * headed for, so it is never handed to a screen that is going. Giving a thing back is only ever to
 * the place it was meant for: a copy saying it has arrived, a place saying its pictures are drawn
 * and every wait for either all name it, since the place a thing is headed for may have changed
 * while it flew, and each wait starts again when it does.
 *
 * What a place draws is updated without telling anybody, since only the layer drawing a copy reads
 * it and reads the latest when it does, and the last drawing of each thing is kept after its places
 * go, so the layer keeps its copy ready rather than drawing it again each time a screen comes back.
 *
 * @param tell - Told of each step, for following one when something looks wrong.
 * @returns The keeper.
 */
const makeTheCarried = (tell: ATelling): TheCarried => {
  let now: TheCarriedNow = { holders: new Map(), flights: new Map(), places: new Map() };
  let layer: AnimatedRef | null = null;
  let named = 0;
  let flown = 0;
  const listeners = new Set<() => void>();
  const kept = new Map<string, () => ReactNode>();
  const givingUp = new Map<number, ReturnType<typeof setTimeout>>();
  const handingBack = new Map<number, ReturnType<typeof setTimeout>>();

  const flightNumbered = (id: number): AFlight | undefined =>
    [...now.flights.values()].find((flight) => flight.id === id);

  const forget = (timers: Map<number, ReturnType<typeof setTimeout>>, id: number) => {
    const timer = timers.get(id);

    if (timer !== undefined) {
      clearTimeout(timer);
      timers.delete(id);
    }
  };

  const commit = (
    holders: Map<string, number>,
    flights: Map<string, AFlight>,
    places: Map<number, ACarriedPlace>,
  ) => {
    const was = now;

    now = { holders, flights, places };

    const flying = new Set([...flights.values()].map((flight) => flight.id));

    [...givingUp.keys(), ...handingBack.keys()].forEach((id) => {
      if (!flying.has(id)) {
        forget(givingUp, id);
        forget(handingBack, id);
      }
    });

    const lost = [...flights.values()].filter(
      (flight) => flight.to === null && flight.wasHeaded && !flight.isLetGo,
    );

    flights.forEach((flight) => {
      const at = flight.to;

      if (was.flights.get(flight.tag)?.to !== at) {
        forget(handingBack, flight.id);
      }

      if (at !== null || flight.isLetGo || flight.wasHeaded) {
        forget(givingUp, flight.id);
      } else if (!givingUp.has(flight.id)) {
        givingUp.set(
          flight.id,
          setTimeout(() => {
            givingUp.delete(flight.id);
            letGo(flight.tag, flight.id);
          }, howItIsCarried(flight.tag).waitsFor),
        );
      }

      if (at !== null && !handingBack.has(flight.id)) {
        handingBack.set(
          flight.id,
          setTimeout(() => {
            handingBack.delete(flight.id);
            handBack(flight.id, at, "tooLong");
          }, HANDED_BACK_WITHIN),
        );
      }
    });

    listeners.forEach((told) => {
      told();
    });

    if (lost.length > 0) {
      queueMicrotask(() => {
        lost.forEach((flight) => {
          drop(flight.id);
        });
      });
    }

    holders.forEach((id, tag) => {
      if (was.holders.get(tag) !== id) {
        tell("shown", { tag, place: id });
      }
    });
  };

  const handBack = (id: number, at: number, why: string) => {
    const flight = flightNumbered(id);

    if (flight === undefined || flight.to !== at || flight.isLetGo) {
      return;
    }

    const flights = new Map(now.flights);
    const holders = new Map(now.holders);

    flights.delete(flight.tag);
    holders.set(flight.tag, flight.to);
    tell("handedBack", { tag: flight.tag, flight: id, to: flight.to, why });
    commit(holders, flights, new Map(now.places));
  };

  const drop = (id: number) => {
    const flight = flightNumbered(id);

    if (flight === undefined || flight.to !== null || flight.isLetGo) {
      return;
    }

    const holders = new Map(now.holders);
    const flights = new Map(now.flights);
    const places = new Map(now.places);

    flights.delete(flight.tag);
    tell("dropped", { tag: flight.tag, flight: id });
    settle(flight.tag, holders, flights, places);
    commit(holders, flights, places);
  };

  const letGo = (tag: string, only: number | null) => {
    const flight = now.flights.get(tag);

    if (flight === undefined || flight.isLetGo || (only !== null && flight.id !== only)) {
      return;
    }

    const flights = new Map(now.flights);

    flights.set(tag, { ...flight, isLetGo: true });
    tell("letGo", { tag, flight: flight.id });
    commit(new Map(now.holders), flights, new Map(now.places));
  };

  const changed = (tag: string, places: Map<number, ACarriedPlace>) => {
    const holders = new Map(now.holders);
    const flights = new Map(now.flights);

    settle(tag, holders, flights, places);
    commit(holders, flights, places);
  };

  return {
    listen: (told) => {
      listeners.add(told);

      return () => {
        listeners.delete(told);
      };
    },
    now: () => now,
    kept: () => kept,
    nameAPlace: () => {
      named += 1;

      return named;
    },
    layerIs: (view) => {
      layer = view;
    },
    join: (id, place) => {
      const places = new Map(now.places);

      places.set(id, place);
      kept.set(place.tag, place.draws);
      tell("joined", { tag: place.tag, place: id, isReady: place.isReady });
      changed(place.tag, places);
    },
    redraw: (id, change) => {
      const place = now.places.get(id);

      if (place !== undefined) {
        Object.assign(place, change);
        kept.set(place.tag, change.draws);
      }
    },
    ready: (id, isReady) => {
      const place = now.places.get(id);

      if (place === undefined || place.isReady === isReady) {
        return;
      }

      const places = new Map(now.places);

      places.set(id, { ...place, isReady });
      tell("ready", { tag: place.tag, place: id, isReady });
      changed(place.tag, places);
    },
    drawn: (id, isDrawn) => {
      const place = now.places.get(id);

      if (place === undefined) {
        return;
      }

      place.isDrawn = isDrawn;

      const landing = [...now.flights.values()].find(
        (flight) => flight.to === id && flight.isLanding,
      );

      if (isDrawn && landing !== undefined) {
        handBack(landing.id, id, "drawn");
      }
    },
    leave: (id) => {
      const place = now.places.get(id);

      if (place === undefined) {
        return;
      }

      const places = new Map(now.places);
      const holders = new Map(now.holders);
      const flights = new Map(now.flights);

      places.delete(id);

      if (holders.get(place.tag) === id) {
        holders.delete(place.tag);
      }

      tell("left", { tag: place.tag, place: id });
      settle(place.tag, holders, flights, places);
      commit(holders, flights, places);
    },
    carry: (tags) => {
      const holders = new Map(now.holders);
      const flights = new Map(now.flights);

      tags.forEach((tag) => {
        const flying = flights.get(tag);

        if (flying !== undefined && !flying.isLetGo) {
          flights.set(tag, {
            ...flying,
            leftFrom: flying.to ?? flying.leftFrom,
            to: null,
            wasHeaded: false,
            isLanding: false,
          });
          tell("carriedOn", { tag, flight: flying.id, from: flying.to });
          settle(tag, holders, flights, now.places);

          return;
        }

        const id = holders.get(tag);
        const place = id === undefined ? undefined : now.places.get(id);

        if (id === undefined || place === undefined) {
          return;
        }

        const from = whereIs(place.at, layer);

        if (from === null) {
          tell("notLifted", { tag, place: id });

          return;
        }

        flown += 1;
        holders.delete(tag);
        flights.set(tag, {
          id: flown,
          tag,
          from,
          draws: place.draws,
          leftFrom: id,
          to: null,
          wasHeaded: false,
          isLanding: false,
          isLetGo: false,
        });
        tell("lifted", {
          tag,
          flight: flown,
          from: id,
          x: from.x,
          y: from.y,
          width: from.width,
          height: from.height,
        });
        settle(tag, holders, flights, now.places);
      });

      commit(holders, flights, new Map(now.places));
    },
    letGo: (tag) => {
      letGo(tag, null);
    },
    arrived: (id, at) => {
      const flight = flightNumbered(id);

      if (flight === undefined || flight.to !== at) {
        return;
      }

      if (now.places.get(flight.to)?.isDrawn !== false) {
        handBack(id, at, "arrived");

        return;
      }

      const flights = new Map(now.flights);

      flights.set(flight.tag, { ...flight, isLanding: true });
      tell("waitingToBeDrawn", { tag: flight.tag, flight: id, to: flight.to });
      commit(new Map(now.holders), flights, new Map(now.places));
      setTimeout(() => {
        handBack(id, at, "notDrawnInTime");
      }, LANDS_WITHIN);
    },
    gone: (id) => {
      const flight = flightNumbered(id);

      if (flight === undefined) {
        return;
      }

      const holders = new Map(now.holders);
      const flights = new Map(now.flights);
      const places = new Map(now.places);

      flights.delete(flight.tag);
      tell("gone", { tag: flight.tag, flight: id });
      settle(flight.tag, holders, flights, places);
      commit(holders, flights, places);
    },
  };
};

export { makeTheCarried };
