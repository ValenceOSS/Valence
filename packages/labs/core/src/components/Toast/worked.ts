import type { Notice } from './Toast.types';
import { show } from './show';

/** Tells the viewer that what they asked for worked. */
const worked = (message: string, notice?: Notice) => show('worked', message, notice);

export { worked };
