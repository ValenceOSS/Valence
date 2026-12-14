import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PenSparkles as EditIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { ScrollRail } from '@ValenceUI/ScrollRail';
import { TextField } from '@ValenceUI/TextField';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { useProfileSetting } from '@ValenceScreens/profiles/useProfileSetting';
import { NAME_MAX, PROFILE_COLOURS } from '@ValenceContracts/schemas/ViewerProfile';
import type { ProfileColour } from '@ValenceContracts/schemas/ViewerProfile';
import { ProfileFace } from '@ValenceScreens/components/ProfileFace/ProfileFace';
import { KeptFaceEditor } from '@ValenceScreens/components/KeptFaceEditor/KeptFaceEditor';
import { ColourChoice } from '@ValenceScreens/components/ColourChoice/ColourChoice';
import { say } from '@ValenceI18n/say';
import type { IdentityRowsProps } from './IdentityRows.types';

const COLOUR_SETTLES_AFTER = 500;

const OFFERED_COLOURS = [
  PROFILE_COLOURS[0],
  PROFILE_COLOURS[1],
  PROFILE_COLOURS[6],
  PROFILE_COLOURS[2],
  PROFILE_COLOURS[8],
  PROFILE_COLOURS[3],
  PROFILE_COLOURS[4],
  PROFILE_COLOURS[11],
  PROFILE_COLOURS[5],
];

/**
 * Who the profile watching is to everybody else: its face, its name and the colour behind it, side
 * by side, the colour moving below the name where there is not room and its swatches scrolling
 * sideways on a rail with its own scrollbar rather than wrapping, each kept the moment it is settled. The name is kept when somebody leaves the field or presses Enter
 * rather than with every letter, and a colour once the picker stops moving, so a stranger never
 * sees half a name or a run of colours on the way to one.
 *
 * @param onKept - Told when a change was kept, so whatever shows the profile elsewhere can catch up.
 */
const IdentityRows = ({ onKept }: IdentityRowsProps) => {
  const profile = useQuery(profileQueries.watching()).data ?? null;
  const keep = useProfileSetting(onKept);
  const [typed, setTyped] = useState<string | null>(null);
  const [colour, setColour] = useState<ProfileColour | null>(null);
  const [sending, setSending] = useState<File | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const settling = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unsent = useRef<ProfileColour | null>(null);

  const sendColour = () => {
    const chosen = unsent.current;

    unsent.current = null;
    settling.current = null;

    if (chosen === null) {
      return;
    }

    keep({ colour: chosen });
    setColour(null);
  };

  const sendColourOnLeaving = useRef(sendColour);

  useEffect(() => {
    sendColourOnLeaving.current = sendColour;
  });

  useEffect(
    () => () => {
      if (settling.current !== null) {
        clearTimeout(settling.current);
        sendColourOnLeaving.current();
      }
    },
    [],
  );

  const keepName = () => {
    if (typed === null || profile === null) {
      return;
    }

    const name = typed.trim();

    setTyped(null);

    if (name === '' || name === profile.name) {
      return;
    }

    keep({ name });
  };

  return (
    <div className="flex flex-wrap items-start gap-x-6 gap-y-4 py-4">
      <Button
        variant="ghost"
        size="none"
        isPill
        isIconOnly
        label={say('common.changePicture')}
        disabled={profile === null}
        isLoading={sending !== null}
        onClick={() => {
          setIsEditing(true);
        }}
        className="relative shrink-0 self-center"
      >
        {profile === null ? (
          <span className="size-16 rounded-full bg-subtle" />
        ) : (
          <ProfileFace
            profile={colour === null ? profile : { ...profile, colour }}
            pending={sending}
            className="size-16 text-xl"
          />
        )}

        <span className="absolute -end-1 -bottom-1 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground ring-[3px] ring-[var(--card-face)]">
          <Icon of={EditIcon} size={12} />
        </span>
      </Button>

      <div className="flex min-w-0 max-w-64 flex-[1_1_10rem] flex-col gap-1.5">
        <span className="text-[0.9375rem] font-semibold leading-tight text-text">
          {say('screens.accountArea.profileSettings.displayName')}
        </span>

        <TextField
          label={say('screens.accountArea.profileSettings.displayName')}
          isLabelHidden
          value={typed ?? profile?.name ?? ''}
          onValueChange={(next) => {
            setTyped(next.slice(0, NAME_MAX));
          }}
          onBlur={keepName}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.currentTarget.blur();
            }

            if (event.key === 'Escape' && typed !== null) {
              event.preventDefault();
              event.stopPropagation();
              setTyped(null);
            }
          }}
          placeholder={say('common.yourName')}
          disabled={profile === null}
          size="lg"
        />
      </div>

      <div className="flex min-w-0 flex-[1_1_12rem] flex-col gap-1.5">
        <span className="text-[0.9375rem] font-semibold leading-tight text-text">
          {say('common.colour')}
        </span>

        <ScrollRail className="-m-1.5">
          <ColourChoice
            className="min-h-9 w-max flex-nowrap p-1.5 [&>*]:shrink-0"
            label={say('common.colour')}
            value={colour ?? profile?.colour ?? PROFILE_COLOURS[3]}
            presets={OFFERED_COLOURS}
            onChange={(next) => {
              if (profile === null) {
                return;
              }

              setColour(next);
              unsent.current = next;

              if (settling.current !== null) {
                clearTimeout(settling.current);
              }

              settling.current = setTimeout(sendColour, COLOUR_SETTLES_AFTER);
            }}
          />
        </ScrollRail>
      </div>

      {profile === null ? null : (
        <KeptFaceEditor
          profile={profile}
          isOpen={isEditing}
          onClose={() => {
            setIsEditing(false);
          }}
          onSending={setSending}
          onKept={onKept}
        />
      )}
    </div>
  );
};

IdentityRows.displayName = 'IdentityRows';

export { IdentityRows };
