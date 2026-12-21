import { act, render } from '@testing-library/react-native';
import { Animated, StyleSheet } from 'react-native';
import type { RenderResult } from '@testing-library/react-native';
import { z } from 'zod';
import { glowOf } from '@ValenceNative/pictures/glowOf';
import { HOUSE_BLOOMS } from '@ValenceNative/pictures/HOUSE_BLOOMS';
import { WayInBackdrop } from '@ValenceTv/components/WayInBackdrop/WayInBackdrop';

let mockIsStill = false;

jest.mock('@ValenceTv/platform/useKeepsStill', () => ({
  useKeepsStill: () => mockIsStill,
}));

const PaintedSchema = z.object({ experimental_backgroundImage: z.string() });

const RED = '#e8503a';

const GREEN = '#3ac47d';

const paintings = (drawn: RenderResult): string[] =>
  drawn.container
    .queryAll((node) => node.type === 'View')
    .flatMap((node) => {
      const painted = PaintedSchema.safeParse(StyleSheet.flatten(node.props.style));

      return painted.success ? [painted.data.experimental_backgroundImage] : [];
    });

describe('WayInBackdrop', () => {
  beforeEach(() => {
    mockIsStill = false;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('lights the way in with the house’s blooms while nobody is picked', async () => {
    const drawn = await render(<WayInBackdrop />);

    expect(paintings(drawn)).toContain(HOUSE_BLOOMS);
    expect(paintings(drawn)).not.toContain(glowOf(RED, true, true));
  });

  it('glows in the colour of whoever is picked', async () => {
    const drawn = await render(<WayInBackdrop tint={RED} />);

    expect(paintings(drawn)).toContain(glowOf(RED, true, true));
  });

  it('fades the next person’s colour in over the last, leaving only theirs once it is in', async () => {
    const finishes: ((result: { finished: boolean }) => void)[] = [];

    jest.spyOn(Animated, 'parallel').mockImplementation(() => ({
      start: (done) => {
        if (done !== undefined) {
          finishes.push(done);
        }
      },
      stop: jest.fn(),
      reset: jest.fn(),
    }));

    const drawn = await render(<WayInBackdrop tint={RED} />);

    await drawn.rerender(<WayInBackdrop tint={GREEN} />);

    expect(paintings(drawn)).toContain(glowOf(RED, true, true));
    expect(paintings(drawn)).toContain(glowOf(GREEN, true, true));

    await act(() => {
      finishes.at(-1)?.({ finished: true });
    });

    expect(paintings(drawn)).not.toContain(glowOf(RED, true, true));
    expect(paintings(drawn)).toContain(glowOf(GREEN, true, true));
  });

  it('keeps both colours while a fade is cut short', async () => {
    const finishes: ((result: { finished: boolean }) => void)[] = [];

    jest.spyOn(Animated, 'parallel').mockImplementation(() => ({
      start: (done) => {
        if (done !== undefined) {
          finishes.push(done);
        }
      },
      stop: jest.fn(),
      reset: jest.fn(),
    }));

    const drawn = await render(<WayInBackdrop tint={RED} />);

    await drawn.rerender(<WayInBackdrop tint={GREEN} />);
    await act(() => {
      finishes.at(-1)?.({ finished: false });
    });

    expect(paintings(drawn)).toContain(glowOf(RED, true, true));
  });

  it('cuts straight to the next colour for somebody who asked for less motion', async () => {
    mockIsStill = true;

    const drawn = await render(<WayInBackdrop tint={RED} />);

    await drawn.rerender(<WayInBackdrop tint={GREEN} />);

    expect(paintings(drawn)).not.toContain(glowOf(RED, true, true));
    expect(paintings(drawn)).toContain(glowOf(GREEN, true, true));
  });

  it('sets a display name so devtools can identify it', () => {
    expect(WayInBackdrop.displayName).toBe('WayInBackdrop');
  });
});
