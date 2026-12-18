import type { Notice } from './Toast.types';
import { show } from './show';

/** Tells the viewer something is under way and will finish on its own. */
const working = (message: string, notice?: Notice) => show('working', message, notice);

export { working };
