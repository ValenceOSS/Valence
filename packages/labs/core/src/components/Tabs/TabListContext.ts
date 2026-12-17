import { createContext, useContext } from 'react';

const TabListContext = createContext<'segmented' | 'underline' | 'plain'>('segmented');

/** Reads the look of the TabList a tab sits in. */
const useTabListLook = () => useContext(TabListContext);

export { TabListContext, useTabListLook };
