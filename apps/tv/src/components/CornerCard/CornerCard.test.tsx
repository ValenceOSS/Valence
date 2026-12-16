import { act, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { z } from 'zod';
import { Hourglass } from '@keyline-icons/react-native';
import { CornerCard } from '@ValenceTv/components/CornerCard/CornerCard';
import { tokens } from '@ValenceTv/theme/tokens';
import { UNDER_THE_BAR } from '@ValenceTv/theme/UNDER_THE_BAR';

const PlacedSchema = z.object({ top: z.number(), right: z.number() });

const SizedSchema = z.object({ fontSize: z.number() });

type Drawn = Awaited<ReturnType<typeof render>>;

const topOf = (drawn: Drawn): number | undefined =>
  (drawn.root === null ? [] : [drawn.root, ...drawn.root.queryAll(() => true)])
    .map((node) => PlacedSchema.safeParse(StyleSheet.flatten(node.props.style)).data?.top)
    .find((top) => top !== undefined);

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('CornerCard', () => {
  it('says what it is given', async () => {
    const drawn = await render(<CornerCard icon={Hourglass} says="Five minutes left" />);

    expect(drawn.getByText('Five minutes left')).toBeTruthy();
  });

  it('goes away by itself once it has been read', async () => {
    const drawn = await render(<CornerCard icon={Hourglass} says="Five minutes left" />);

    await act(async () => {
      jest.advanceTimersByTime(10_000);
      await Promise.resolve();
    });

    expect(drawn.queryByText('Five minutes left')).toBeNull();
  });

  it('says it large enough to read from across the room', async () => {
    const drawn = await render(<CornerCard icon={Hourglass} says="Five minutes left" />);

    expect(
      SizedSchema.parse(StyleSheet.flatten(drawn.getByText('Five minutes left').props.style))
        .fontSize,
    ).toBe(tokens.type.body);
  });

  it('sits just below the bar where asked, clear of what is playing in the corner', async () => {
    const level = await render(<CornerCard icon={Hourglass} says="Five minutes left" />);

    expect(topOf(level)).not.toBe(UNDER_THE_BAR);

    const below = await render(
      <CornerCard icon={Hourglass} says="Five minutes left" isUnderTheBar />,
    );

    expect(topOf(below)).toBe(UNDER_THE_BAR);
  });
});
