/**
 * Whether this browser will hand over a graphics card to draw with, which it may not even where it
 * knows of WebGPU, on a machine whose card it does not trust.
 *
 * @returns Whether it hands one over.
 */
const hasAGpuAdapter = async (): Promise<boolean> =>
  'gpu' in navigator && (await navigator.gpu.requestAdapter()) !== null;

export { hasAGpuAdapter };
