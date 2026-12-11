import { Alert, Platform } from 'react-native';
import { askOnScreen } from '@ValenceTv/navigation/prompts';
import type { PromptButton } from '@ValenceTv/navigation/prompts';
import type { OneChoice } from '@ValenceNative/requests/ChooseOne';

/**
 * Asks for one of several choices over the screen, one button for each and the cancelling one
 * last: in tvOS's own alert, which holds every one, and elsewhere in Valence's own prompt, since
 * Android TV's alert keeps only three buttons and cannot be put away with Back.
 *
 * @param choice - The choices, and which one cancels.
 * @param onPicked - Told the position of the choice picked, the cancelling one's for Back.
 * @param system - Which system the television runs.
 */
const chooseOnScreen = (
  choice: OneChoice,
  onPicked: (index: number) => void,
  system: typeof Platform.OS = Platform.OS,
): void => {
  const buttons: PromptButton[] = choice.options.map((text, at) => ({
    text,
    style: at === choice.cancelButtonIndex ? 'cancel' : 'default',
    onPress: () => {
      onPicked(at);
    },
  }));

  if (system === 'ios') {
    Alert.alert(choice.title, choice.message, buttons);

    return;
  }

  askOnScreen({ title: choice.title, message: choice.message, buttons });
};

export { chooseOnScreen };
