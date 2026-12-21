import { Animated, Text } from 'react-native';
import { render } from '@testing-library/react-native';
import { Rising } from '@ValenceTv/components/Rising/Rising';

let mockIsStill = false;

jest.mock('@ValenceTv/platform/useKeepsStill', () => ({ useKeepsStill: () => mockIsStill }));

const started = () => {
  const spring = jest.spyOn(Animated, 'spring');
  const timing = jest.spyOn(Animated, 'timing');

  return { spring, timing };
};

beforeEach(() => {
  mockIsStill = false;
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Rising', () => {
  it('draws what arrives all but invisible, so the remote can still land on it', async () => {
    jest.spyOn(Animated, 'spring').mockReturnValue({
      start: jest.fn(),
      stop: jest.fn(),
      reset: jest.fn(),
    });
    const drawn = await render(
      <Rising>
        <Text>Arrives</Text>
      </Rising>,
    );

    expect(drawn.getByText('Arrives').parent).toHaveStyle({ opacity: 0.02 });
  });

  it('springs into place in its turn, after whatever came before it', async () => {
    const { spring } = started();

    await render(
      <Rising turn={2} after={100}>
        <Text>Arrives</Text>
      </Rising>,
    );

    expect(spring).toHaveBeenCalledWith(
      expect.any(Animated.Value),
      expect.objectContaining({ toValue: 1, delay: 220 }),
    );
  });

  it('fades in where it belongs for somebody who has asked for less motion', async () => {
    mockIsStill = true;
    const { spring, timing } = started();

    await render(
      <Rising turn={1}>
        <Text>Arrives</Text>
      </Rising>,
    );

    expect(spring).not.toHaveBeenCalled();
    expect(timing).toHaveBeenCalledWith(
      expect.any(Animated.Value),
      expect.objectContaining({ toValue: 1, duration: 180, delay: 60 }),
    );
  });

  it('is simply there when it is already in place', async () => {
    const { spring, timing } = started();
    const drawn = await render(
      <Rising isArrived>
        <Text>Arrives</Text>
      </Rising>,
    );

    expect(spring).not.toHaveBeenCalled();
    expect(timing).not.toHaveBeenCalled();
    expect(drawn.getByText('Arrives').parent).toHaveStyle({ opacity: 1 });
  });

  it('stops arriving when it goes away', async () => {
    const stop = jest.fn();
    jest.spyOn(Animated, 'spring').mockReturnValue({ start: jest.fn(), stop, reset: jest.fn() });
    const drawn = await render(
      <Rising>
        <Text>Arrives</Text>
      </Rising>,
    );

    await drawn.unmount();

    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('takes the full width of its column where asked', async () => {
    const drawn = await render(
      <Rising stretches isArrived>
        <Text>Arrives</Text>
      </Rising>,
    );

    expect(drawn.getByText('Arrives').parent).toHaveStyle({ alignSelf: 'stretch' });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(Rising.displayName).toBe('Rising');
  });
});
