import { createContext } from 'react';
import type { InputGroupState } from './InputGroupContext.types';

const InputGroupContext = createContext<InputGroupState | null>(null);

export { InputGroupContext };
