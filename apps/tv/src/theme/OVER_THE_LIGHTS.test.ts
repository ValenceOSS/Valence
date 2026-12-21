import { OVER_THE_LIGHTS } from '@ValenceTv/theme/OVER_THE_LIGHTS';
import { withAlpha } from '@ValenceCore/functions/withAlpha';
import { tokens } from '@ValenceTv/theme/tokens';

describe('OVER_THE_LIGHTS', () => {
  it('writes quieter words in the text colour, a little see-through', () => {
    expect(OVER_THE_LIGHTS.color).toBe(withAlpha(tokens.colours.text, 0.74));
  });

  it('shades them with the page’s own colour so they read over bright lights', () => {
    expect(OVER_THE_LIGHTS.textShadowColor).toBe(withAlpha(tokens.colours.canvas, 0.7));
    expect(OVER_THE_LIGHTS.textShadowOffset).toEqual({ width: 0, height: 1 });
    expect(OVER_THE_LIGHTS.textShadowRadius).toBe(10);
  });
});
