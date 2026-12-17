import { createContext, useContext } from 'react';

type ToggleGroupLook = { look: 'segmented' | 'tools'; size: 'xs' | 'sm' | 'md' };

/** The look and size a ToggleGroup gives the toggles inside it. */
const ToggleGroupContext = createContext<ToggleGroupLook | null>(null);

/** Reads the look of the ToggleGroup a toggle sits in, if any. */
const useToggleGroup = () => useContext(ToggleGroupContext);

export { ToggleGroupContext, useToggleGroup };
export type { ToggleGroupLook };
