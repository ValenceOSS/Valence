import { luminanceOf } from '@ValenceCore/functions/luminanceOf';

/** The contrast ratio between two colours, from 1 for the same colour to 21 for black on white. */
const contrast = (a: string, b: string) => {
  const [x = 0, y = 0] = [luminanceOf(a) ?? 0, luminanceOf(b) ?? 0].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

export { contrast };
