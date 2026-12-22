import { Animated } from 'react-native';
import { render } from '@testing-library/react-native';
import { IS_A_CARD } from '@ValenceMobile/components/APageStack/IS_A_CARD';
import { CLOCK_LINE } from '@ValenceMobile/platform/CLOCK_LINE';
import { TheTopBar } from './TheTopBar';

const CLOCK_TAKES = 120;

const HALF_THE_BAR = 26;

describe('TheTopBar', () => {
  it('names the page once it has scrolled past its head', async () => {
    const drawn = await render(
      <TheTopBar title="Arrival" scrolled={new Animated.Value(200)} from={100} isPast />,
    );

    expect(drawn.getByText('Arrival')).toBeTruthy();
  });

  it('names nothing on a page with no name to give', async () => {
    const drawn = await render(
      <TheTopBar scrolled={new Animated.Value(0)} from={100} isPast={false} />,
    );

    expect(drawn.queryByText('Arrival')).toBeNull();
  });

  it('names the page at the bottom of the bar where the clock sits at the left', async () => {
    const drawn = await render(
      <TheTopBar title="Arrival" scrolled={new Animated.Value(200)} from={100} isPast />,
    );

    expect(drawn.getByText('Arrival').parent).toHaveStyle({ bottom: 0 });
    expect(drawn.getByText('Arrival').parent).not.toHaveStyle({
      top: CLOCK_LINE - HALF_THE_BAR,
    });
  });

  it('names the page in the clock’s row, short of the clock, where the clock sits at the right', async () => {
    const drawn = await render(
      <TheTopBar
        title="Arrival"
        scrolled={new Animated.Value(200)}
        from={100}
        isPast
        clockTakes={CLOCK_TAKES}
      />,
    );

    expect(drawn.getByText('Arrival').parent).toHaveStyle({
      right: CLOCK_TAKES + 12,
      top: CLOCK_LINE - HALF_THE_BAR,
    });
  });

  it('names the page at the bottom of the bar on a card, wherever the clock sits', async () => {
    const drawn = await render(
      <IS_A_CARD.Provider value>
        <TheTopBar
          title="Arrival"
          scrolled={new Animated.Value(200)}
          from={100}
          isPast
          clockTakes={CLOCK_TAKES}
        />
      </IS_A_CARD.Provider>,
    );

    expect(drawn.getByText('Arrival').parent).toHaveStyle({ bottom: 0 });
    expect(drawn.getByText('Arrival').parent).not.toHaveStyle({
      top: CLOCK_LINE - HALF_THE_BAR,
    });
  });
});
