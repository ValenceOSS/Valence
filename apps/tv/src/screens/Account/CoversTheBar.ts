import { createContext } from 'react';

const CoversTheBar = createContext<(isCovering: boolean) => void>(() => {});

export { CoversTheBar };
