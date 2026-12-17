import { useContext } from 'react';
import { RadioGroupContext } from './RadioGroupContext';

/** The look the surrounding RadioGroup draws its options in. */
const useRadioLook = () => useContext(RadioGroupContext);

export { useRadioLook };
