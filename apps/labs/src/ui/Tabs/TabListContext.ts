import { createContext, useContext } from 'react';

/** The look a TabList gives the tabs inside it. */
const TabListContext = createContext<'segmented' | 'underline' | 'plain'>('segmented');

/** Reads the look of the TabList a tab sits in. */
const useTabListLook = () => useContext(TabListContext);

export { TabListContext, useTabListLook };
