import { useContext } from "react";
import { RadioGroupContext } from "@ValenceLabs/core/components/RadioGroup/RadioGroupContext";

/** The look the surrounding RadioGroup draws its options in. */
const useRadioLook = () => useContext(RadioGroupContext);

export { useRadioLook };
