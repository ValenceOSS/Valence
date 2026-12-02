import { KeyRound } from '@keyline-icons/react-native';
import { useState } from 'react';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Words } from '@ValenceMobile/components/Words/Words';
import { signInThroughTheBrowser } from '@ValenceMobile/platform/signInThroughTheBrowser';
import { platformInUse } from '@ValenceClient/platform/installPlatform';
import { whyNoPasskeysAt } from '@ValenceClient/session/whyNoPasskeysAt';
import type { UseAPasskeyProps } from './UseAPasskey.types';
import { say } from '@ValenceI18n/say';

/**
 * Signs somebody in with a passkey, through the Valence web page in the system's browser sheet.
 *
 * Closing the sheet says nothing, because somebody who changed their mind knows they did. Where the
 * phone reaches the server at an address passkeys cannot work at, such as an IP address, the button
 * is greyed out and says why, rather than opening a page that can only ask for a password.
 *
 * @param label - What the button says.
 * @param onIn - Told once they are through.
 * @param profileId - The profile somebody already chose, which the page then asks for straight away.
 */
const UseAPasskey = ({ label, onIn, profileId }: UseAPasskeyProps) => {
  const [isTrying, setIsTrying] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const address = platformInUse().serverAddress();
  const unable = address === null ? null : whyNoPasskeysAt(address);

  const tryIt = async () => {
    setIsTrying(true);
    setHasFailed(false);

    const outcome = await signInThroughTheBrowser(profileId ?? null);

    setIsTrying(false);

    if (outcome === 'in') {
      onIn();

      return;
    }

    setHasFailed(outcome === 'failed');
  };

  return (
    <>
      {hasFailed ? <Words tone="danger">{say('common.thatDidNotSignYouIn')}</Words> : null}

      <Button
        tone="ghost"
        icon={KeyRound}
        isBusy={isTrying}
        isDisabled={unable !== null}
        onPress={() => {
          void tryIt();
        }}
      >
        {label}
      </Button>

      {unable === null ? null : (
        <Words size="small" tone="muted" isCentred>
          {unable}
        </Words>
      )}
    </>
  );
};

UseAPasskey.displayName = 'UseAPasskey';

export { UseAPasskey };
