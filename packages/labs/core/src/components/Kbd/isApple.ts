/** Whether this device is a Mac, iPhone or iPad, where the command key stands in for Ctrl. */
const isApple = (): boolean =>
  /Mac|iPhone|iPad|iPod/u.test(navigator.platform || navigator.userAgent);

export { isApple };
