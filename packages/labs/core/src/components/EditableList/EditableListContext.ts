import { createContext } from 'react';

const EditableListContext = createContext<{ settled: boolean; afterRemove: () => void }>({
  settled: false,
  afterRemove: () => undefined,
});

export { EditableListContext };
