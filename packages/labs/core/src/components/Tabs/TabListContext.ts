import { createContext } from 'react';

const TabListContext = createContext<'segmented' | 'underline' | 'plain'>('segmented');

export { TabListContext };
