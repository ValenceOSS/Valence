import { createContext } from 'react';

const WAITS_FOR_DRAWING = createContext<{ waitFor: () => () => void } | null>(null);

export { WAITS_FOR_DRAWING };
