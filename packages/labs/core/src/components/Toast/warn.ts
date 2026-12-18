import type { Notice } from './Toast.types';
import { show } from './show';

/** Warns the viewer about something they should know before going on. */
const warn = (message: string, notice?: Notice) => show('warning', message, notice);

export { warn };
