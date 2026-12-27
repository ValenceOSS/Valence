import { createContext } from 'react';
import type { RefObject } from 'react';

const pageScrollerContext = createContext<RefObject<HTMLElement | null> | null>(null);

export { pageScrollerContext };
