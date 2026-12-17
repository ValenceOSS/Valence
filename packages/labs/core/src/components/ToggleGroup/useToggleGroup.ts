import { useContext } from 'react';
import { ToggleGroupContext } from './ToggleGroupContext';

/** Reads the look of the ToggleGroup a toggle sits in, if any. */
const useToggleGroup = () => useContext(ToggleGroupContext);

export { useToggleGroup };
