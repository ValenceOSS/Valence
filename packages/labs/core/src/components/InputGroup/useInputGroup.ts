import { useContext } from "react";
import { InputGroupContext } from "@ValenceLabs/core/components/InputGroup/InputGroupContext";

/** The size and shape a surrounding InputGroup sets for the pieces inside it, if there is one. */
const useInputGroup = () => useContext(InputGroupContext);

export { useInputGroup };
