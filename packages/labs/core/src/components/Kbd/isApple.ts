import { systemOf } from '@ValenceCore/functions/systemOf';

const APPLE = new Set(['macos', 'ios', 'ipados']);

/** Whether this device is a Mac, iPhone or iPad, where the command key stands in for Ctrl. */
const isApple = (): boolean => APPLE.has(systemOf(navigator.userAgent)?.system ?? '');

export { isApple };
