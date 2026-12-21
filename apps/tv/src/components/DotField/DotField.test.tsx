import { StyleSheet } from 'react-native';
import { render } from '@testing-library/react-native';
import type { RenderResult } from '@testing-library/react-native';
import { z } from 'zod';
import { DotField } from '@ValenceTv/components/DotField/DotField';

const RowSchema = z.object({
  height: z.number(),
  opacity: z.number().optional(),
  experimental_backgroundImage: z.string(),
});

const rows = (drawn: RenderResult) =>
  drawn.container
    .queryAll((node) => node.type === 'View')
    .flatMap((node) => {
      const row = RowSchema.safeParse(StyleSheet.flatten(node.props.style));

      return row.success
        ? [
            {
              height: row.data.height,
              ...(row.data.opacity === undefined ? {} : { opacity: row.data.opacity }),
            },
          ]
        : [];
    });

describe('DotField', () => {
  it('draws dots solid down to where they start to fade, then a fainter row of dots at a time', async () => {
    const drawn = await render(<DotField high={120} fadesOver={60} />);
    const [solid, ...fading] = rows(drawn);

    expect(solid).toEqual({ height: 60 });
    expect(fading).toHaveLength(10);
    expect(fading.every((row) => row.height === 6)).toBe(true);
  });

  it('fades each row a little more than the one above it, never to nothing', async () => {
    const drawn = await render(<DotField high={120} fadesOver={60} />);
    const shown = rows(drawn)
      .slice(1)
      .map((row) => row.opacity ?? 1);

    expect(shown).toEqual([...shown].sort((left, right) => right - left));
    expect(shown.at(-1)).toBeGreaterThan(0);
    expect(shown[0]).toBeLessThan(1);
  });

  it('fades over one row at least, however short the fade', async () => {
    const drawn = await render(<DotField high={10} fadesOver={0} />);

    expect(rows(drawn).slice(1)).toHaveLength(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DotField.displayName).toBe('DotField');
  });
});
