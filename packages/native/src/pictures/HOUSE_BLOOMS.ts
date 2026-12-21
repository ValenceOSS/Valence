import { HOUSE_LIGHTS } from '@ValenceCore/tokens/houseLights';
import { withAlpha } from '@ValenceCore/functions/withAlpha';

const HOUSE_BLOOMS = [
  { at: '12% 8%', strength: 0.36 },
  { at: '88% 14%', strength: 0.36 },
  { at: '10% 48%', strength: 0.28 },
  { at: '90% 52%', strength: 0.28 },
  { at: '20% 86%', strength: 0.22 },
  { at: '82% 90%', strength: 0.22 },
]
  .map(
    (where, at) =>
      `radial-gradient(ellipse 80% 45% at ${where.at}, ${withAlpha(HOUSE_LIGHTS[at % HOUSE_LIGHTS.length] ?? HOUSE_LIGHTS[0], where.strength)}, transparent 70%)`,
  )
  .join(', ');

export { HOUSE_BLOOMS };
