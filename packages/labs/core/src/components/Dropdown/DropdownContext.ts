import { createContext, useContext, type RefObject } from 'react';

type DropdownState = {
  open: boolean;
  trigger: RefObject<HTMLElement | null>;
  nested: boolean;
  point?: RefObject<{ x: number; y: number } | null>;
};

const DropdownContext = createContext<DropdownState | null>(null);

const useDropdown = () => {
  const state = useContext(DropdownContext);
  if (state === null) throw new Error('Dropdown parts must sit inside DropdownRoot');
  return state;
};

export { DropdownContext, useDropdown };
export type { DropdownState };
