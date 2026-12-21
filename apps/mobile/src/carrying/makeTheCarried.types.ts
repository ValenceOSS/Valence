import type { ReactNode } from 'react';
import type { AnimatedRef } from 'react-native-reanimated';

type ARectOnScreen = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type ACarriedPlace = {
  tag: string;
  at: AnimatedRef;
  draws: () => ReactNode;
  adds: ((side: number) => ReactNode) | null;
  isReady: boolean;
  isDrawn: boolean;
};

type AFlight = {
  id: number;
  tag: string;
  from: ARectOnScreen;
  draws: () => ReactNode;
  leftFrom: number;
  to: number | null;
  wasHeaded: boolean;
  isLanding: boolean;
  isLetGo: boolean;
};

type TheCarriedNow = {
  holders: ReadonlyMap<string, number>;
  flights: ReadonlyMap<string, AFlight>;
  places: ReadonlyMap<number, ACarriedPlace>;
};

type TheCarried = {
  listen: (told: () => void) => () => void;
  now: () => TheCarriedNow;
  kept: () => ReadonlyMap<string, () => ReactNode>;
  nameAPlace: () => number;
  layerIs: (layer: AnimatedRef | null) => void;
  join: (id: number, place: ACarriedPlace) => void;
  redraw: (id: number, change: Pick<ACarriedPlace, 'draws' | 'adds'>) => void;
  ready: (id: number, isReady: boolean) => void;
  drawn: (id: number, isDrawn: boolean) => void;
  leave: (id: number) => void;
  carry: (tags: readonly string[]) => void;
  letGo: (tag: string) => void;
  arrived: (flight: number, at: number) => void;
  gone: (flight: number) => void;
};

export type { ACarriedPlace, AFlight, ARectOnScreen, TheCarried, TheCarriedNow };
