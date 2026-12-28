import { useQuery } from '@tanstack/react-query';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { SettingChoice } from '@ValenceScreens/components/SettingChoice/SettingChoice';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { useProfileSetting } from '@ValenceScreens/profiles/useProfileSetting';
import { languageChoices } from '@ValenceClient/language/languageChoices';
import { readLanguagesInUse } from '@ValenceClient/language/readLanguagesInUse';
import { SAME_AS_THE_DEVICE } from '@ValenceClient/language/SAME_AS_THE_DEVICE';
import { isLanguage } from '@ValenceI18n/isLanguage';
import { languageName } from '@ValenceI18n/languageName';
import { SettingInfo } from '@ValenceScreens/components/SettingInfo/SettingInfo';
import { say } from '@ValenceI18n/say';
import type { LanguageRowProps } from './LanguageRow.types';

/**
 * The language the profile watching speaks wherever it watches, kept the moment it is chosen.
 *
 * @param onKept - Told when the choice was kept, so the words on screen can follow it.
 */
const LanguageRow = ({ onKept }: LanguageRowProps) => {
  const profile = useQuery(profileQueries.watching()).data ?? null;
  const keep = useProfileSetting(onKept);
  const serverLanguage = readLanguagesInUse().server;

  return (
    <ListRow
      title={say('common.language')}
      description={say('screens.accountArea.short.language')}
      info={
        <SettingInfo
          name={say('common.language')}
          detail={say('screens.accountArea.profileSettings.languageFollowsThisProfileAtOnce')}
        />
      }
    >
      {profile === null ? null : (
        <SettingChoice
          label={say('common.language')}
          options={languageChoices(
            serverLanguage === null
              ? undefined
              : say('screens.accountArea.profileSettings.sameAsTheServer', {
                  language: languageName(serverLanguage),
                }),
          )}
          selectedId={profile.language ?? SAME_AS_THE_DEVICE}
          onSelect={(chosen) => {
            keep({ language: isLanguage(chosen) ? chosen : null });
          }}
        />
      )}
    </ListRow>
  );
};

LanguageRow.displayName = 'LanguageRow';

export { LanguageRow };
