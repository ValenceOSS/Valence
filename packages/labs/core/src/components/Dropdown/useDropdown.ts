import { useContext } from "react";
import { DropdownContext } from "@ValenceLabs/core/components/Dropdown/DropdownContext";

/** The open state and trigger of the dropdown a part sits in, failing loudly outside one. */
const useDropdown = () => {
  const state = useContext(DropdownContext);
  if (state === null) throw new Error("Dropdown parts must sit inside DropdownRoot");
  return state;
};

export { useDropdown };
