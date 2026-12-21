import { withAlpha } from '@ValenceCore/functions/withAlpha';
import { tokens } from '@ValenceTv/theme/tokens';

const OVER_THE_LIGHTS = {
  color: withAlpha(tokens.colours.text, 0.74),
  textShadowColor: withAlpha(tokens.colours.canvas, 0.7),
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 10,
} as const;

export { OVER_THE_LIGHTS };
