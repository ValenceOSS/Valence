import { createContext } from 'react';

const RailCardClose = createContext<() => void>(() => undefined);

export { RailCardClose };
