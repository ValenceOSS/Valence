import { createContext } from 'react';

const HoldersAround = createContext<readonly string[]>([]);

HoldersAround.displayName = 'HoldersAround';

export { HoldersAround };
