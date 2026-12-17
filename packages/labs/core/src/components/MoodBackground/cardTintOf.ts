import { channelsOf } from './channelsOf';
import { deepTintOf } from './deepTintOf';
import type { MoodLight } from './MoodBackground.types';

const AT = /^\s*[\d.]+%\s+([\d.]+)%/u;

/** The tint a dialog takes from its artwork: the lights along the picture's foot, averaged and deepened. */
const cardTintOf = (lights: readonly MoodLight[]): string | null => {
  const placed = lights.flatMap((light) => {
    const down = AT.exec(light.at ?? '')?.[1];
    const channels = channelsOf(light.color);
    return down === undefined || channels === null ? [] : [{ down: Number(down), channels }];
  });
  const foot = Math.max(...placed.map((light) => light.down));
  const along = placed.filter((light) => light.down === foot);
  if (along.length === 0) return null;
  const [red = 0, green = 0, blue = 0] = [0, 1, 2].map(
    (i) => along.reduce((sum, light) => sum + light.channels[i]!, 0) / along.length,
  );
  return deepTintOf([red, green, blue]);
};

export { cardTintOf };
