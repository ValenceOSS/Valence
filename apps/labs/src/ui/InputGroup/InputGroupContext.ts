import { createContext, useContext } from 'react';

type InputGroupState = { size: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; shape: 'rounded' | 'pill' };

const InputGroupContext = createContext<InputGroupState | null>(null);

/** The size and shape a surrounding InputGroup sets for the pieces inside it, if there is one. */
const useInputGroup = () => useContext(InputGroupContext);

export { InputGroupContext, useInputGroup };
export type { InputGroupState };
