import { createContext } from 'react';
import type { PreviewCardGroupState } from './PreviewCard.types';

const PreviewCardGroupContext = createContext<PreviewCardGroupState | null>(null);

export { PreviewCardGroupContext };
