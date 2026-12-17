import type { Notice } from './Toast.types';
import { show } from './show';

/** Tells the viewer something that happened, with no verdict attached. */
const say = (message: string, notice?: Notice) => show('info', message, notice);

export { say };
