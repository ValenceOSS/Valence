import { createContext } from 'react';
import type { RadioLook } from './RadioGroup.types';

const RadioGroupContext = createContext<RadioLook>('plain');

export { RadioGroupContext };
