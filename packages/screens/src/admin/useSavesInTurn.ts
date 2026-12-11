import { useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { QueryKey } from '@tanstack/react-query';
import type { Sent } from '@ValenceClient/requests/sendToRequests';
import { failureOfRefusal } from '@ValenceScreens/admin/failureOf';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { say } from '@ValenceI18n/say';

/**
 * Saves settings sent whole, showing each change at once and saving them one after another in the
 * order they were made, since a slower earlier save landing last would undo a later change. If the
 * service refuses one, what it holds is read again once every save still waiting has gone, so the
 * page settles on the settings in force without a read landing between two saves and putting back
 * what a later one changed.
 *
 * @param queryKey - Where the settings are kept.
 * @param save - Sends the settings, whole.
 * @returns Changes the settings to those given, saying what changed by its name.
 */
const useSavesInTurn = <Settings>(
  queryKey: QueryKey,
  save: (settings: Settings) => Promise<Sent<Settings>>,
) => {
  const cache = useQueryClient();
  const saving = useRef<Promise<void>>(Promise.resolve());
  const waiting = useRef(0);
  const isOutOfStep = useRef(false);

  return (changed: Settings, what: string) => {
    void cache.cancelQueries({ queryKey });
    cache.setQueryData(queryKey, changed);
    waiting.current += 1;

    saving.current = saving.current
      .then(() => save(changed))
      .then(
        ({ refusal }) => {
          tellOutcome(
            say('screens.adminArea.giveUpRulesList.whatSaved', { what }),
            failureOfRefusal(refusal),
          );
          isOutOfStep.current ||= refusal !== null;
        },
        () => {
          tellOutcome(
            '',
            say('screens.downloadsPanel.giveUpRulesList.whatCouldNotBeSaved', { what }),
          );
          isOutOfStep.current = true;
        },
      )
      .then(() => {
        waiting.current -= 1;

        if (waiting.current === 0 && isOutOfStep.current) {
          isOutOfStep.current = false;
          void cache.invalidateQueries({ queryKey });
        }
      });
  };
};

export { useSavesInTurn };
