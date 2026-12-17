import { createContext, useContext } from 'react';
import type { RadioLook } from './RadioGroup.types';

const RadioGroupContext = createContext<RadioLook>('plain');

/** The look the surrounding RadioGroup draws its options in. */
const useRadioLook = () => useContext(RadioGroupContext);

export { RadioGroupContext, useRadioLook };
