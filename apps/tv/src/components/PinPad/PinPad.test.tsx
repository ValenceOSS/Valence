import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { z } from 'zod';
import { act, fireEvent, render, userEvent } from '@testing-library/react-native';
import type { RenderResult } from '@testing-library/react-native';
import { PinPad } from '@ValenceTv/components/PinPad/PinPad';
import { tokens } from '@ValenceTv/theme/tokens';

type Heard = (event: { eventType: string }) => void;

const mockRemote = new Set<Heard>();

jest.mock('react-native/Libraries/Components/TV/TVEventHandler', () => ({
  __esModule: true,
  default: {
    addListener: (heard: Heard) => {
      mockRemote.add(heard);

      return {
        remove: () => {
          mockRemote.delete(heard);
        },
      };
    },
  },
}));

type Told = {
  onFull?: (pin: string) => void;
  onValueChange?: (value: string) => void;
  isDisabled?: boolean;
  isWrong?: boolean;
  startsWith?: string;
};

const Holder = ({ told }: { told: Told }) => {
  const [value, setValue] = useState(told.startsWith ?? '');

  return (
    <PinPad
      value={value}
      digits={4}
      onValueChange={(typed) => {
        setValue(typed);
        told.onValueChange?.(typed);
      }}
      onFull={told.onFull ?? jest.fn()}
      isWrong={told.isWrong ?? false}
      isDisabled={told.isDisabled ?? false}
      hasPreferredFocus
    />
  );
};

const drawPinPad = (told: Told = {}) => render(<Holder told={told} />);

const BoxSchema = z.object({ height: z.literal(96) });

const pressOnTheRemote = (eventType: string) =>
  act(() => {
    for (const heard of mockRemote) {
      heard({ eventType });
    }
  });

const pressKey = (drawn: RenderResult, name: string) =>
  userEvent.press(drawn.getByRole('button', { name }));

const aMomentPasses = () =>
  act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
  });

beforeEach(() => {
  mockRemote.clear();
});

describe('PinPad', () => {
  it('lays out a key for every digit and one to take a digit back, the first taking the focus', async () => {
    const drawn = await drawPinPad();

    for (const digit of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']) {
      expect(drawn.getByRole('button', { name: digit })).toBeTruthy();
    }
    expect(drawn.getByRole('button', { name: 'Delete' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: '1' })).toHaveProp('hasTVPreferredFocus', true);
    expect(drawn.getByRole('button', { name: '2' })).not.toHaveProp('hasTVPreferredFocus', true);
  });

  it('types the digit pressed and takes the last one back on Delete', async () => {
    const onValueChange = jest.fn();
    const drawn = await drawPinPad({ onValueChange });

    await pressKey(drawn, '7');
    await pressKey(drawn, '3');
    await pressKey(drawn, 'Delete');

    expect(onValueChange.mock.calls).toEqual([['7'], ['73'], ['7']]);
  });

  it('hands the PIN on a moment after its last digit, so the last dot has time to show', async () => {
    const onFull = jest.fn();
    const drawn = await drawPinPad({ onFull });

    await pressKey(drawn, '2');
    await pressKey(drawn, '4');
    await pressKey(drawn, '6');
    await pressKey(drawn, '8');

    expect(onFull).not.toHaveBeenCalled();

    await aMomentPasses();

    expect(onFull).toHaveBeenCalledWith('2468');
    expect(onFull).toHaveBeenCalledTimes(1);
  });

  it('takes no more digits, and none back, once the PIN is whole', async () => {
    const onValueChange = jest.fn();
    const drawn = await drawPinPad({ onValueChange, startsWith: '246' });

    await pressKey(drawn, '8');
    await pressKey(drawn, '9');
    await pressKey(drawn, 'Delete');

    expect(onValueChange.mock.calls).toEqual([['2468']]);
  });

  it('types with the number keys of a remote that has them, and takes one back on its delete key', async () => {
    const onValueChange = jest.fn();
    await drawPinPad({ onValueChange });

    await pressOnTheRemote('0');
    await pressOnTheRemote('5');
    await pressOnTheRemote('9');
    await pressOnTheRemote('delete');

    expect(onValueChange.mock.calls).toEqual([['0'], ['05'], ['059'], ['05']]);
  });

  it('pays no heed to the remote’s other buttons', async () => {
    const onValueChange = jest.fn();
    await drawPinPad({ onValueChange });

    await pressOnTheRemote('select');
    await pressOnTheRemote('right');
    await pressOnTheRemote('playPause');

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('keeps its keys where the remote can stay on them while a PIN is checked, ignoring their presses', async () => {
    const onValueChange = jest.fn();
    const drawn = await drawPinPad({ onValueChange, isDisabled: true, startsWith: '12' });

    expect(drawn.getByRole('button', { name: '5' })).not.toBeDisabled();

    await pressKey(drawn, '5');
    await pressKey(drawn, 'Delete');
    await pressOnTheRemote('5');
    await pressOnTheRemote('delete');

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('marks the box the next digit goes in, with a dot in each typed', async () => {
    const drawn = await drawPinPad({ startsWith: '1' });
    const boxes = drawn.container.queryAll(
      (node) =>
        node.type === 'View' && BoxSchema.safeParse(StyleSheet.flatten(node.props.style)).success,
    );

    expect(boxes[0]?.children).toHaveLength(1);
    expect(boxes[1]?.children).toHaveLength(0);
    expect(boxes[1]).toHaveStyle({ borderColor: tokens.colours.text });
    expect(boxes[2]).not.toHaveStyle({ borderColor: tokens.colours.text });
  });

  it('edges every box in red after a wrong PIN', async () => {
    const drawn = await drawPinPad({ isWrong: true, startsWith: '1' });
    const boxes = drawn.container.queryAll(
      (node) =>
        node.type === 'View' && BoxSchema.safeParse(StyleSheet.flatten(node.props.style)).success,
    );

    expect(boxes).toHaveLength(4);
    for (const box of boxes) {
      expect(box).toHaveStyle({ borderColor: tokens.colours.danger });
    }
  });

  it('lights the key the remote is on', async () => {
    const drawn = await drawPinPad();

    await fireEvent(drawn.getByRole('button', { name: '4' }), 'focus');

    expect(drawn.getByText('4')).toHaveStyle({ color: tokens.colours.onAccent });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PinPad.displayName).toBe('PinPad');
  });
});
