import { useContext } from 'react';
import { PreviewCardGroupContext } from './PreviewCardGroupContext';

/** The shared card that preview cards inside a PreviewCardGroup hand their detail to, if there is one. */
const usePreviewCardGroup = () => useContext(PreviewCardGroupContext);

export { usePreviewCardGroup };
