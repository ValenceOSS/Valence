import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SelectField } from '@ValenceUI/SelectField';
import { TextField } from '@ValenceUI/TextField';
import { aboutQueries } from '@ValenceClient/query/aboutQueries';
import { valenceUserAgent } from '@ValenceCore/network/valenceUserAgent';
import { say } from '@ValenceI18n/say';
import { XTREAM_USER_AGENTS } from './XTREAM_USER_AGENTS';
import type { XtreamUserAgentFieldProps } from './XtreamUserAgentField.types';

type UserAgentChoice = 'valence' | 'vlc' | 'chrome' | 'custom';

/**
 * Which of the offered user agents one is, or that it is one of its own.
 *
 * @param userAgent - The user agent, or nothing for Valence's own.
 * @returns The choice it is.
 */
const userAgentChoiceOf = (userAgent: string | null): UserAgentChoice =>
  userAgent === null
    ? 'valence'
    : userAgent === XTREAM_USER_AGENTS.vlc
      ? 'vlc'
      : userAgent === XTREAM_USER_AGENTS.chrome
        ? 'chrome'
        : 'custom';

/**
 * The user agent a choice and what was typed for a custom one come to.
 *
 * @param choice - What was chosen.
 * @param typed - What was typed for a custom one.
 * @returns The user agent, or nothing for Valence's own, which a custom one left empty is too.
 */
const userAgentOf = (choice: UserAgentChoice, typed: string): string | null =>
  choice === 'valence'
    ? null
    : choice === 'custom'
      ? typed.trim() === ''
        ? null
        : typed.trim()
      : XTREAM_USER_AGENTS[choice];

/**
 * Which user agent an Xtream source asks its provider as: Valence's own, VLC's, which most providers
 * let in, a browser's, or one typed in, each shown as what it sends. Told the user agent it comes to
 * whenever it changes.
 *
 * @param initial - The user agent it starts at, or nothing for Valence's own.
 * @param onChange - Told the user agent, or nothing for Valence's own.
 */
const XtreamUserAgentField = ({ initial, onChange }: XtreamUserAgentFieldProps) => {
  const about = useQuery(aboutQueries.server());
  const ourVersion = about.data?.version ?? null;
  const [choice, setChoice] = useState<UserAgentChoice>(() => userAgentChoiceOf(initial));
  const [typed, setTyped] = useState(() =>
    userAgentChoiceOf(initial) === 'custom' ? (initial ?? '') : '',
  );

  return (
    <>
      <SelectField
        label={say('screens.adminArea.xtreamUserAgentField.userAgent')}
        description={say(
          'screens.adminArea.xtreamUserAgentField.leaveItAsValenceUnlessYourProviderOnlyLetsCertainAppsIn',
        )}
        options={[
          {
            id: 'valence',
            label: say('common.valence'),
            ...(ourVersion === null ? {} : { detail: valenceUserAgent(ourVersion) }),
          },
          {
            id: 'vlc',
            label: say('screens.adminArea.xtreamUserAgentField.vlc'),
            detail: XTREAM_USER_AGENTS.vlc,
          },
          {
            id: 'chrome',
            label: say('common.chrome'),
            detail: (
              <span className="block max-w-60 truncate" title={XTREAM_USER_AGENTS.chrome}>
                {XTREAM_USER_AGENTS.chrome}
              </span>
            ),
          },
          { id: 'custom', label: say('screens.adminArea.addLibraryDialog.custom') },
        ]}
        value={choice}
        showsDetail
        onSelect={(next) => {
          const chosen: UserAgentChoice =
            next === 'vlc' || next === 'chrome' || next === 'custom' ? next : 'valence';

          setChoice(chosen);
          onChange(userAgentOf(chosen, typed));
        }}
      />
      {choice === 'custom' ? (
        <TextField
          label={say('screens.adminArea.xtreamUserAgentField.userAgentToSend')}
          value={typed}
          onValueChange={(value) => {
            setTyped(value);
            onChange(userAgentOf('custom', value));
          }}
          autoComplete="off"
        />
      ) : null}
    </>
  );
};

XtreamUserAgentField.displayName = 'XtreamUserAgentField';

export { XtreamUserAgentField };
