import { createContext } from 'react';

const EditableListContext = createContext<{
  settled: boolean;
  afterRemove: () => void;
  leaves: () => void;
  goes: () => void;
}>({
  settled: false,
  afterRemove: () => undefined,
  leaves: () => undefined,
  goes: () => undefined,
});

export { EditableListContext };
