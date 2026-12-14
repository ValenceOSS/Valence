import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@ValenceUI/Button';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { ProfileFace } from '@ValenceScreens/components/ProfileFace/ProfileFace';
import { KeptFaceEditor } from '@ValenceScreens/components/KeptFaceEditor/KeptFaceEditor';
import { say } from '@ValenceI18n/say';
import type { AccountHeadProps } from './AccountHead.types';

/**
 * Whose account is open, at the top of its list as the phone shows it: the profile's face large in
 * the middle, ringed in its own colour, its name with any marks such as being an admin beside it,
 * and since when it has been watching. Pressing the face opens the picture editor, kept the moment
 * it is used.
 *
 * @param marks - Badges beside the name, such as being an admin.
 * @param onKept - Told when a new face was kept.
 */
const AccountHead = ({ marks, onKept }: AccountHeadProps) => {
  const profile = useQuery(profileQueries.watching()).data ?? null;
  const [isEditing, setIsEditing] = useState(false);
  const [sending, setSending] = useState<File | null>(null);
  const since =
    profile === null
      ? null
      : new Date(profile.createdAt).toLocaleDateString(undefined, {
          month: 'long',
          year: 'numeric',
        });

  return (
    <div className="flex flex-col items-center gap-2 px-1 pb-1 text-center">
      {profile === null ? (
        <span className="size-20 shrink-0 rounded-full bg-subtle" />
      ) : (
        <Button
          variant="ghost"
          size="none"
          isPill
          isIconOnly
          label={say('common.changePicture')}
          isLoading={sending !== null}
          onClick={() => {
            setIsEditing(true);
          }}
        >
          <span
            className="flex size-20 rounded-full p-1"
            style={{
              boxShadow: `0 0 0 1.5px color-mix(in oklab, ${profile.colour} 70%, transparent)`,
            }}
          >
            <ProfileFace profile={profile} pending={sending} className="size-full text-2xl" />
          </span>
        </Button>
      )}

      <div className="flex max-w-full min-w-0 flex-col items-center gap-0.5">
        <span className="flex max-w-full min-w-0 items-center justify-center gap-2">
          <span className="truncate text-lg font-semibold text-text">{profile?.name ?? ''}</span>
          {marks}
        </span>

        {since === null ? null : (
          <span className="truncate text-xs font-medium text-text/80">
            {say('common.watchingSince', { when: since })}
          </span>
        )}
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

AccountHead.displayName = 'AccountHead';

export { AccountHead };
