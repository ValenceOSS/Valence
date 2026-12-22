import { fireEvent, render } from '@testing-library/react-native';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { StyleSheet, useColorScheme } from 'react-native';
import { initialWindowMetrics } from 'react-native-safe-area-context';
import { z } from 'zod';
import { theColours } from '@ValenceMobile/theme/theColours';
import { Words } from '@ValenceMobile/components/Words/Words';
import { CARD_SCROLL } from '@ValenceMobile/components/APageStack/CARD_SCROLL';
import { IS_A_CARD } from '@ValenceMobile/components/APageStack/IS_A_CARD';
import { BackArrow } from '@ValenceMobile/components/BackArrow/BackArrow';
import { TheTopBar } from '@ValenceMobile/components/Screen/components/TheTopBar/TheTopBar';
import { SCREEN_EDGE_DRAWN } from '@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN';
import { useWhereTheClockIs } from '@ValenceMobile/hooks/useWhereTheClockIs';
import { CLOCK_LINE } from '@ValenceMobile/platform/CLOCK_LINE';
import { CLOCK_ROW_HIGH } from '@ValenceMobile/platform/CLOCK_ROW_HIGH';
import { Screen } from './Screen';

jest.mock('react-native/Libraries/Utilities/useColorScheme');

jest.mock('@ValenceMobile/hooks/useWhereTheClockIs', () => ({
  useWhereTheClockIs: jest.fn(() => null),
}));

jest.mock('@ValenceMobile/components/BackArrow/BackArrow', () => {
  const { BackArrow: drawn } = jest.requireActual<{ BackArrow: typeof BackArrow }>(
    '@ValenceMobile/components/BackArrow/BackArrow',
  );

  return { BackArrow: jest.fn(drawn) };
});

jest.mock('@ValenceMobile/components/Screen/components/TheTopBar/TheTopBar', () => {
  const { TheTopBar: drawn } = jest.requireActual<{ TheTopBar: typeof TheTopBar }>(
    '@ValenceMobile/components/Screen/components/TheTopBar/TheTopBar',
  );

  return { TheTopBar: jest.fn(drawn) };
});

const PaddedSchema = z.object({ paddingLeft: z.number() });

const ASIDE = { drawn: <Words>Beside</Words>, wide: 280, apart: 24 };

const CLOCK_TAKES = 120;

const ROOM_ABOVE = initialWindowMetrics?.insets.top ?? 0;

beforeEach(() => {
  jest.mocked(useColorScheme).mockReturnValue('dark');
  jest.mocked(useWhereTheClockIs).mockReturnValue(null);
  jest.mocked(BackArrow).mockClear();
  jest.mocked(TheTopBar).mockClear();
});

describe('Screen', () => {
  it('draws what is on it', async () => {
    const drawn = await render(
      <Screen>
        <Words>On the ground</Words>
      </Screen>,
      { wrapper: CacheScope },
    );

    expect(drawn.getByText('On the ground')).toBeTruthy();
  });

  it('draws it on the theme ground', async () => {
    const drawn = await render(
      <Screen>
        <Words>On the ground</Words>
      </Screen>,
      { wrapper: CacheScope },
    );

    expect(JSON.stringify(drawn.toJSON())).toContain(theColours.dark.surface);
  });

  it('scrolls where there is more than fits', async () => {
    const drawn = await render(
      <Screen scrolls>
        <Words>Long</Words>
      </Screen>,
      { wrapper: CacheScope },
    );

    expect(drawn.getByText('Long')).toBeTruthy();
  });

  it('bounces when dragged, unless told to hold still while all of it fits', async () => {
    const bouncing = await render(
      <Screen scrolls>
        <Words>Short</Words>
      </Screen>,
      { wrapper: CacheScope },
    );

    expect(JSON.stringify(bouncing.toJSON())).toContain('"alwaysBounceVertical":true');

    const still = await render(
      <Screen scrolls holdsStillWhileItFits>
        <Words>Short</Words>
      </Screen>,
      { wrapper: CacheScope },
    );

    expect(JSON.stringify(still.toJSON())).toContain('"alwaysBounceVertical":false');
  });

  it('tells whoever asked only when the page leaves its top or comes back to it', async () => {
    const onScrolled = jest.fn();
    const drawn = await render(
      <Screen scrolls onScrolled={onScrolled}>
        <Words>Long</Words>
      </Screen>,
      { wrapper: CacheScope },
    );
    const scrolledTo = (y: number) => ({ nativeEvent: { contentOffset: { y } } });

    await fireEvent.scroll(drawn.getByText('Long'), scrolledTo(10));
    await fireEvent.scroll(drawn.getByText('Long'), scrolledTo(40));
    await fireEvent.scroll(drawn.getByText('Long'), scrolledTo(0));

    expect(onScrolled.mock.calls).toEqual([[true], [false]]);
  });

  describe('on a card, a finger that drags the page to its top and keeps pulling', () => {
    const pullThenLift = async (heldFor: number) => {
      const card = {
        atTop: jest.fn<void, [boolean]>(),
        pullDown: jest.fn<void, [number]>(),
        letGo: jest.fn<void, [number, number]>(),
      };
      const drawn = await render(
        <CARD_SCROLL.Provider value={card}>
          <Screen scrolls>
            <Words>Long</Words>
          </Screen>
        </CARD_SCROLL.Provider>,
        { wrapper: CacheScope },
      );
      const page = drawn.getByText('Long');
      const finger = (pageY: number, timestamp: number) => ({ nativeEvent: { pageY, timestamp } });

      await fireEvent.scroll(page, { nativeEvent: { contentOffset: { y: 100 } } });
      await fireEvent(page, 'touchStart', finger(300, 0));
      await fireEvent(page, 'scrollBeginDrag');
      await fireEvent(page, 'touchMove', finger(350, 20));
      await fireEvent.scroll(page, { nativeEvent: { contentOffset: { y: 0 } } });
      await fireEvent(page, 'touchMove', finger(450, 60));
      await fireEvent(page, 'touchMove', finger(550, 100));
      await fireEvent(page, 'touchEnd', finger(550, 100 + heldFor));

      return card;
    };

    it('drags the card with it, and lets go of it as fast as it was moving', async () => {
      const card = await pullThenLift(0);

      expect(card.pullDown).toHaveBeenLastCalledWith(200);
      expect(card.letGo).toHaveBeenCalledWith(200, expect.any(Number));
      expect(card.letGo.mock.calls[0]?.[1]).toBeGreaterThan(1);
    });

    it('lets go of it still once the finger has stopped before lifting', async () => {
      const card = await pullThenLift(500);

      expect(card.letGo).toHaveBeenCalledWith(200, 0);
    });
  });

  it('draws a long run of rows only as they come near the screen, after what is on it', async () => {
    const drawn = await render(
      <Screen
        scrolls
        rows={{
          count: 5_000,
          keyOf: (at) => at.toString(),
          draw: (at) => <Words>{`Row ${at.toString()}`}</Words>,
        }}
        afterRows={<Words>After</Words>}
      >
        <Words>Before</Words>
      </Screen>,
      { wrapper: CacheScope },
    );

    expect(drawn.getByText('Before')).toBeTruthy();
    expect(drawn.getByText('Row 0')).toBeTruthy();
    expect(drawn.queryByText('Row 4999')).toBeNull();
  });

  it('tells whoever asked when a page of rows leaves its top', async () => {
    const onScrolled = jest.fn();
    const drawn = await render(
      <Screen
        scrolls
        onScrolled={onScrolled}
        rows={{ count: 1, keyOf: () => 'one', draw: () => <Words>Row</Words> }}
      >
        <Words>Long</Words>
      </Screen>,
      { wrapper: CacheScope },
    );

    await fireEvent.scroll(drawn.getByText('Long'), { nativeEvent: { contentOffset: { y: 40 } } });

    expect(onScrolled).toHaveBeenCalledWith(true);
  });
  describe('with a column held still down the left', () => {
    const pageLeftWithout = async () => {
      const plain = await render(
        <Screen>
          <Words>On the ground</Words>
        </Screen>,
        { wrapper: CacheScope },
      );
      const padded = PaddedSchema.parse(
        StyleSheet.flatten(plain.getByText('On the ground').parent?.props.style),
      );

      await plain.unmount();

      return padded.paddingLeft;
    };

    it('draws the column', async () => {
      const drawn = await render(
        <Screen aside={ASIDE}>
          <Words>On the ground</Words>
        </Screen>,
        { wrapper: CacheScope },
      );

      expect(drawn.getByText('Beside')).toBeTruthy();
      expect(drawn.getByText('On the ground')).toBeTruthy();
    });

    it('pushes what is on it over by the column and the room between them', async () => {
      const left = await pageLeftWithout();
      const drawn = await render(
        <Screen aside={ASIDE}>
          <Words>On the ground</Words>
        </Screen>,
        { wrapper: CacheScope },
      );

      expect(drawn.getByText('On the ground').parent).toHaveStyle({
        paddingLeft: left + ASIDE.wide + ASIDE.apart,
      });
    });

    it('holds the column at the left edge, as wide as it says', async () => {
      const left = await pageLeftWithout();
      const drawn = await render(
        <Screen aside={ASIDE}>
          <Words>On the ground</Words>
        </Screen>,
        { wrapper: CacheScope },
      );

      expect(drawn.getByText('Beside').parent).toHaveStyle({
        left,
        position: 'absolute',
        width: ASIDE.wide,
      });
    });

    it('pushes a page that scrolls over too', async () => {
      const left = await pageLeftWithout();
      const drawn = await render(
        <Screen scrolls aside={ASIDE}>
          <Words>Long</Words>
        </Screen>,
        { wrapper: CacheScope },
      );

      expect(JSON.stringify(drawn.toJSON())).toContain(
        `"paddingLeft":${(left + ASIDE.wide + ASIDE.apart).toString()}`,
      );
    });
  });

  describe('on a folding phone whose clock sits at the right of the top row', () => {
    beforeEach(() => {
      jest.mocked(useWhereTheClockIs).mockReturnValue(CLOCK_TAKES);
    });

    it('starts a page that rises beside the way back level with it, in the clock’s row', async () => {
      const drawn = await render(
        <Screen onBack={jest.fn()} risesBesideTheArrow>
          <Words>On the ground</Words>
        </Screen>,
        { wrapper: CacheScope },
      );

      expect(drawn.getByText('On the ground').parent).toHaveStyle({
        paddingTop: CLOCK_LINE - CLOCK_ROW_HIGH / 2,
      });
    });

    it('starts any other page with a way back below the clock’s row', async () => {
      const drawn = await render(
        <Screen onBack={jest.fn()}>
          <Words>On the ground</Words>
        </Screen>,
        { wrapper: CacheScope },
      );

      expect(drawn.getByText('On the ground').parent).toHaveStyle({
        paddingTop: Math.max(ROOM_ABOVE + SCREEN_EDGE_DRAWN, CLOCK_LINE + 36),
      });
    });

    it('puts the way back beside the clock on a page that grows a bar, and names the page there', async () => {
      const drawn = await render(
        <Screen scrolls onBack={jest.fn()} head={<Words>Head</Words>} title="Arrival">
          <Words>Long</Words>
        </Screen>,
        { wrapper: CacheScope },
      );

      expect(drawn.getByText('Long')).toBeTruthy();
      expect(jest.mocked(BackArrow).mock.lastCall?.[0]).toMatchObject({ isBesideTheClock: true });
      expect(jest.mocked(TheTopBar).mock.lastCall?.[0]).toMatchObject({
        clockTakes: CLOCK_TAKES,
      });
    });

    it('keeps the way back in the corner of a card', async () => {
      const drawn = await render(
        <IS_A_CARD.Provider value>
          <Screen scrolls onBack={jest.fn()} head={<Words>Head</Words>} title="Arrival">
            <Words>Long</Words>
          </Screen>
        </IS_A_CARD.Provider>,
        { wrapper: CacheScope },
      );

      expect(drawn.getByText('Long')).toBeTruthy();
      expect(jest.mocked(BackArrow).mock.lastCall?.[0]).toMatchObject({ isBesideTheClock: false });
      expect(jest.mocked(TheTopBar).mock.lastCall?.[0]).toMatchObject({ clockTakes: null });
    });
  });
});
