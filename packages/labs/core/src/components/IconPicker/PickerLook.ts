import { createContext } from 'react';

const PickerLook = createContext<{
  kind: 'icons' | 'emoji';
  colour: string;
  chosen: string | null;
}>({ kind: 'emoji', colour: 'currentColor', chosen: null });

export { PickerLook };
