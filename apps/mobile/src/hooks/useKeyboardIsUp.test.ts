import { act, renderHook } from '@testing-library/react-native';
import { Keyboard } from 'react-native';
import type { KeyboardEvent } from 'react-native';
import { useKeyboardIsUp } from '@ValenceMobile/hooks/useKeyboardIsUp';

const RISING: KeyboardEvent = {
  duration: 250,
  easing: 'keyboard',
  endCoordinates: { screenX: 0, screenY: 516, width: 393, height: 336 },
  startCoordinates: { screenX: 0, screenY: 852, width: 393, height: 336 },
  isEventFromThisApp: true,
};

afterEach(() => {
  jest.restoreAllMocks();
});

/**
 * What was listening for one of the keyboard's events.
 *
 * @param listening - The spy on the keyboard's listeners.
 * @param event - The event listened for.
 * @returns What it calls.
 */
const heardOn = (listening: jest.SpiedFunction<typeof Keyboard.addListener>, event: string) =>
  listening.mock.calls.find(([listenedFor]) => listenedFor === event)?.[1];

describe('useKeyboardIsUp', () => {
  it('starts out down where the keyboard is down', async () => {
    const { result } = await renderHook(() => useKeyboardIsUp());

    expect(result.current).toBe(false);
  });

  it('is up as the keyboard starts to rise, and down as it starts to fall', async () => {
    const listening = jest.spyOn(Keyboard, 'addListener');
    const { result } = await renderHook(() => useKeyboardIsUp());

    await act(() => {
      heardOn(listening, 'keyboardWillShow')?.(RISING);
    });

    expect(result.current).toBe(true);

    await act(() => {
      heardOn(listening, 'keyboardWillHide')?.(RISING);
    });

    expect(result.current).toBe(false);
  });

  it('hears the keyboard once it has finished too, for whoever missed it starting', async () => {
    const listening = jest.spyOn(Keyboard, 'addListener');
    const { result } = await renderHook(() => useKeyboardIsUp());

    await act(() => {
      heardOn(listening, 'keyboardDidShow')?.(RISING);
    });

    expect(result.current).toBe(true);

    await act(() => {
      heardOn(listening, 'keyboardDidHide')?.(RISING);
    });

    expect(result.current).toBe(false);
  });

  it('stops listening once nothing needs to know', async () => {
    const remove = jest.fn();

    jest.spyOn(Keyboard, 'addListener').mockReturnValue({ remove });
    const { unmount } = await renderHook(() => useKeyboardIsUp());

    await unmount();

    expect(remove).toHaveBeenCalledTimes(4);
  });
});
