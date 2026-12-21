import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * Whether the system's keyboard is up, told as it starts to rise and fall on an iPhone, so what
 * follows it moves with it, and once it has on Android, which says no sooner. An iPhone is heard
 * once it has finished too, for whatever starts listening while the keyboard is on its way, which
 * has missed the start and would otherwise keep what it was told when it began.
 *
 * @returns Whether it is up.
 */
const useKeyboardIsUp = (): boolean => {
  const [isUp, setIsUp] = useState(() => Keyboard.isVisible());

  useEffect(() => {
    const rises =
      Platform.OS === 'ios'
        ? (['keyboardWillShow', 'keyboardDidShow'] as const)
        : (['keyboardDidShow'] as const);
    const falls =
      Platform.OS === 'ios'
        ? (['keyboardWillHide', 'keyboardDidHide'] as const)
        : (['keyboardDidHide'] as const);
    const heard = [
      ...rises.map((event) =>
        Keyboard.addListener(event, () => {
          setIsUp(true);
        }),
      ),
      ...falls.map((event) =>
        Keyboard.addListener(event, () => {
          setIsUp(false);
        }),
      ),
    ];

    return () => {
      heard.forEach((listening) => {
        listening.remove();
      });
    };
  }, []);

  return isUp;
};

export { useKeyboardIsUp };
