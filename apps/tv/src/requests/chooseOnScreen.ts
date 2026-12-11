import { Alert } from 'react-native';
import type { ChooseOne } from '@ValenceNative/requests/ChooseOne';

/**
 * Asks for one of several choices as the television asks anything, in a prompt over the screen,
 * one button for each and the cancelling one last.
 *
 * @param choice - The choices, and which one cancels.
 * @param onPicked - Told the position of the choice picked.
 */
const chooseOnScreen: ChooseOne = (choice, onPicked) => {
  Alert.alert(
    choice.title,
    choice.message,
    choice.options.map((text, at) => ({
      text,
      style: at === choice.cancelButtonIndex ? 'cancel' : 'default',
      onPress: () => {
        onPicked(at);
      },
    })),
  );
};

export { chooseOnScreen };
