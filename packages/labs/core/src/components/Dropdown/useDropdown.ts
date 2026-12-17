import { useContext } from 'react';
import { DropdownContext } from './DropdownContext';

const useDropdown = () => {
  const state = useContext(DropdownContext);
  if (state === null) throw new Error('Dropdown parts must sit inside DropdownRoot');
  return state;
};

export { useDropdown };
