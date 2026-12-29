import { Alert } from 'react-native';
import { t } from '@ValenceI18n/t';

/**
 * Asks somebody to confirm a press a plugin marked as needing it, in the television's own alert,
 * with the plugin's words shown as plain words.
 *
 * @param question - What the plugin asked to be confirmed.
 * @returns Whether they went ahead.
 */
const askToConfirmOnTv = (question: string): Promise<boolean> =>
  new Promise((settle) => {
    Alert.alert(
      t('common.areYouSure'),
      question,
      [
        { text: t('common.cancel'), style: 'cancel', onPress: () => settle(false) },
        { text: t('common.continue'), onPress: () => settle(true) },
      ],
      { cancelable: true, onDismiss: () => settle(false) },
    );
  });

export { askToConfirmOnTv };
