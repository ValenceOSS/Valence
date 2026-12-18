import { useContext } from 'react';
import { TabListContext } from './TabListContext';

/** Reads the look of the TabList a tab sits in. */
const useTabListLook = () => useContext(TabListContext);

export { useTabListLook };
