import type { Notice } from './Toast.types';
import { show } from './show';

/** Tells the viewer that what they asked for didn't work, in their terms rather than the server's. */
const failed = (message: string, notice?: Notice) => show('failed', message, notice);

export { failed };
