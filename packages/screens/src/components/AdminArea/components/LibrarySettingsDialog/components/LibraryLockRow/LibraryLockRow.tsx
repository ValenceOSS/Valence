import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { saveLibraryLock } from '@ValenceClient/admin/saveLibraryLock';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { SettingInfo } from '@ValenceScreens/components/SettingInfo/SettingInfo';
import { SettingChoice } from '@ValenceScreens/components/SettingChoice/SettingChoice';
import type { LibraryLockRowProps } from './LibraryLockRow.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const USUAL_MINUTES = '60';

const RELOCK_CHOICES = [
  { id: '5', label: sayCount('common.count.minutes', 5) },
  { id: '15', label: sayCount('common.count.minutes', 15) },
  { id: '30', label: sayCount('common.count.minutes', 30) },
  { id: USUAL_MINUTES, label: sayCount('common.count.hours', 1) },
  { id: '240', label: sayCount('common.count.hours', 4) },
  { id: '1440', label: sayCount('common.count.hours', 24) },
];

/**
 * Locks a library behind a password or PIN, saying how long an unlocking lasts, or takes the lock
 * away, as one row of its settings with a switch: turning it on opens a small form beneath the row,
 * turning it off takes the lock away, and a lock that is there can be changed beside it. Saved on its own rather than with the rest of
 * the library's settings, since a lock is not something to change by accident while renaming it.
 *
 * @param libraryId - The library.
 * @param hasLock - Whether it is locked already.
 */
const LibraryLockRow = ({ libraryId, hasLock }: LibraryLockRowProps) => {
  const cache = useQueryClient();
  const [isSetting, setIsSetting] = useState(false);
  const [secret, setSecret] = useState('');
  const [minutes, setMinutes] = useState(USUAL_MINUTES);

  const save = (lock: string | null) => {
    void saveLibraryLock(libraryId, {
      secret: lock,
      relockMinutes: Number.parseInt(minutes, 10),
    }).then((saved) => {
      tellOutcome(
        lock === null
          ? say('screens.adminArea.libraryLockRow.unlockedForGood')
          : say('screens.adminArea.libraryLockRow.locked'),
        saved ? null : say('screens.adminArea.libraryLockRow.couldNotSave'),
      );

      if (saved) {
        setSecret('');
        setIsSetting(false);
        void cache.invalidateQueries({ queryKey: libraryQueries.key });
      }
    });
  };

  return (
    <>
      <ListRow
        title={say('screens.adminArea.libraryLockRow.lock')}
        info={
          <SettingInfo
            name={say('screens.adminArea.libraryLockRow.lock')}
            detail={say('screens.adminArea.libraryLockRow.lockDetail')}
          />
        }
      >
        <span className="flex items-center gap-3">
          {hasLock && !isSetting ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setIsSetting(true);
              }}
            >
              {say('common.change')}
            </Button>
          ) : null}
          <Switch
            label={say('screens.adminArea.libraryLockRow.lock')}
            hideLabel
            checked={hasLock || isSetting}
            onCheckedChange={(isOn) => {
              if (isOn) {
                setIsSetting(true);
              } else if (hasLock) {
                save(null);
              } else {
                setSecret('');
                setIsSetting(false);
              }
            }}
          />
        </span>
      </ListRow>

      {isSetting ? (
        <div className="flex flex-col gap-3 py-3">
          <div className="flex flex-wrap items-end gap-3">
            <Field
              label={say('screens.adminArea.libraryLockRow.newSecret')}
              className="min-w-0 flex-1"
            >
              <Input
                type="password"
                size="sm"
                value={secret}
                autoComplete="new-password"
                autoFocus
                onValueChange={setSecret}
              />
            </Field>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-text">
                {say('screens.adminArea.libraryLockRow.locksAgainAfter')}
              </span>
              <SettingChoice
                label={say('screens.adminArea.libraryLockRow.locksAgainAfter')}
                options={RELOCK_CHOICES}
                selectedId={minutes}
                onSelect={setMinutes}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSecret('');
                setIsSetting(false);
              }}
            >
              {say('common.cancel')}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={secret.length < 4}
              onClick={() => {
                save(secret);
              }}
            >
              {say('screens.adminArea.libraryLockRow.lockIt')}
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
};

LibraryLockRow.displayName = 'LibraryLockRow';

export { LibraryLockRow };
