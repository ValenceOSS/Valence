import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { Bin as BinIcon, Key as KeyIcon, PenLine as PenLineIcon } from '@keyline-icons/react';
import { Check as CheckFilledIcon } from '@keyline-icons/react/fill';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { AlertDialog } from '@ValenceLabs/core/components/AlertDialog/AlertDialog';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { describePasskeyUnavailability } from '@ValenceScreens/passkeys/isPasskeySupported';
import { platformInUse } from '@ValenceClient/platform/installPlatform';
import {
  deletePasskey,
  isThisSessionConfirmed,
  listPasskeys,
  registerPasskey,
  renamePasskey,
} from '@ValenceClient/session/auth';
import { ConfirmItIsYou } from '@ValenceScreens/components/PasskeySetup/components/ConfirmItIsYou/ConfirmItIsYou';
import type { Passkey } from '@ValenceContracts/schemas/Passkey';
import type { PasskeySetupProps } from './PasskeySetup.types';
import { say } from '@ValenceI18n/say';

const DEFAULT_NAME = say('common.thisDevice');

/**
 * Lets somebody enrol a passkey on this device and remove ones they no longer have, once they have
 * said they mean it, so they can sign in with a fingerprint or a security key instead of a password. Lists what is already enrolled with
 * when each was last used, since a passkey nobody recognises is one worth removing.
 *
 * A client whose passkeys are added in the browser offers to open Valence there instead. A session
 * signed in too long ago for the server to let it add one asks for the password first.
 *
 * @param onChanged - Called after a passkey is added or removed, so the account page can refresh.
 */
const PasskeySetup = ({ onChanged }: PasskeySetupProps) => {
  const [passkeys, setPasskeys] = useState<Passkey[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [name, setName] = useState(DEFAULT_NAME);
  const [isAdding, setIsAdding] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [removing, setRemoving] = useState<Passkey | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(true);

  const unavailable = describePasskeyUnavailability();
  const whereTheyAreAdded = platformInUse().passkeys();

  const refresh = useCallback(async () => {
    try {
      setPasskeys(await listPasskeys());
    } catch {
      setMessage(say('screens.passkeySetup.couldNotLoadYourPasskeys'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (unavailable !== null) {
      return;
    }

    void isThisSessionConfirmed().then(setIsConfirmed);
  }, [unavailable]);

  const add = async () => {
    setMessage(null);
    setIsAdding(true);

    try {
      const outcome = await registerPasskey(name.trim() === '' ? DEFAULT_NAME : name.trim());

      if (outcome.kind === 'failed') {
        setMessage(outcome.reason);

        return;
      }

      if (outcome.kind === 'cancelled') {
        return;
      }

      if (outcome.kind === 'unconfirmed') {
        setIsConfirmed(false);

        return;
      }

      setName(DEFAULT_NAME);
      await refresh();
      onChanged?.();
    } finally {
      setIsAdding(false);
    }
  };

  const rename = async (passkey: Passkey) => {
    setMessage(null);

    const next = renameValue.trim();

    if (next === '') {
      setMessage(say('screens.passkeySetup.giveThePasskeyAName'));

      return;
    }

    if (!(await renamePasskey(passkey.id, next))) {
      setMessage(say('screens.passkeySetup.thatPasskeyCouldNotBeRenamed'));

      return;
    }

    setRenamingId(null);
    await refresh();
    onChanged?.();
  };

  const remove = async (passkey: Passkey) => {
    setMessage(null);
    setIsRemoving(true);

    const isRemoved = await deletePasskey(passkey.id);

    setIsRemoving(false);
    setRemoving(null);

    if (!isRemoved) {
      setMessage(say('screens.passkeySetup.thatPasskeyCouldNotBeRemoved'));

      return;
    }

    await refresh();
    onChanged?.();
  };

  return (
    <div className="flex flex-col">
      <ListRow
        title={say('common.passkeys')}
        description={unavailable ?? say('screens.passkeySetup.signInWithTheFaceFingerprint')}
      >
        <span className="text-sm text-text/60">
          {isLoading
            ? say('screens.passkeySetup.reading')
            : passkeys.length === 0
              ? say('screens.passkeySetup.noneYet')
              : say('screens.passkeySetup.lengthOnThisAccount', {
                  length: passkeys.length.toString(),
                })}
        </span>
      </ListRow>

      <div className="flex flex-col gap-4 empty:hidden [&:not(:empty)]:pb-4">
        {message === null ? null : (
          <p role="alert" className="text-sm text-error">
            {message}
          </p>
        )}

        {isLoading || passkeys.length === 0 ? null : (
          <ul className="flex flex-col divide-y divide-line rounded-[calc(16px*var(--round))] border border-line">
            {passkeys.map((passkey) => (
              <li key={passkey.id} className="flex min-h-12 items-center gap-3 px-3 py-2">
                {renamingId === passkey.id ? (
                  <form
                    noValidate
                    className="flex w-full items-end gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void rename(passkey);
                    }}
                  >
                    <Field label={say('common.passkeyName')} className="flex-1">
                      <Input value={renameValue} onValueChange={setRenameValue} />
                    </Field>

                    <Button type="submit" variant="primary" icon={CheckFilledIcon} morph={false}>
                      {say('common.save')}
                    </Button>

                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setRenamingId(null);
                      }}
                    >
                      {say('common.cancel')}
                    </Button>
                  </form>
                ) : (
                  <>
                    <span className="flex min-w-0 flex-1 items-center gap-2.5 text-sm font-medium text-text">
                      <Icon of={KeyIcon} size={16} tone="muted" className="shrink-0" />
                      <span className="truncate">
                        {passkey.name ?? say('screens.passkeySetup.unnamedPasskey')}
                      </span>
                    </span>

                    <span className="flex shrink-0 items-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={PenLineIcon}
                        label={say('common.renameName', {
                          name: passkey.name ?? say('screens.passkeySetup.unnamedPasskey'),
                        })}
                        onClick={() => {
                          setRenamingId(passkey.id);
                          setRenameValue(passkey.name ?? '');
                        }}
                      />

                      <Button
                        variant="error"
                        size="sm"
                        icon={BinIcon}
                        label={say('common.forgetName', {
                          name: passkey.name ?? say('screens.passkeySetup.unnamedPasskey'),
                        })}
                        onClick={() => {
                          setRemoving(passkey);
                        }}
                      />
                    </span>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}

        {unavailable === null && !isConfirmed ? (
          <ConfirmItIsYou
            onConfirmed={() => {
              setIsConfirmed(true);
            }}
          />
        ) : unavailable === null ? (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void add();
            }}
          >
            <Field label={say('common.passkeyName')} hideLabel>
              <Input
                placeholder={say('common.passkeyName')}
                value={name}
                onValueChange={setName}
                end={
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    icon={KeyIcon}
                    morph={false}
                    loading={isAdding}
                  >
                    {say('common.addAPasskey')}
                  </Button>
                }
              />
            </Field>
          </form>
        ) : whereTheyAreAdded.kind === 'through-a-sign-in-page' ? (
          <div>
            <Button
              variant="secondary"
              size="md"
              icon={KeyIcon}
              morph={false}
              onClick={() => {
                whereTheyAreAdded.addOne();
              }}
            >
              {say('screens.passkeySetup.addInYourBrowser')}
            </Button>
          </div>
        ) : null}
      </div>

      <AlertDialog
        title={say('common.removeName', {
          name: removing?.name ?? say('screens.passkeySetup.unnamedPasskey'),
        })}
        detail={say('phone.theAccount.theSecurity.itWillNoLongerSignYou')}
        confirmLabel={say('common.removeIt')}
        destructive
        busy={isRemoving}
        open={removing !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setRemoving(null);
          }
        }}
        onConfirm={() => {
          if (removing !== null) {
            void remove(removing);
          }
        }}
      />
    </div>
  );
};

PasskeySetup.displayName = 'PasskeySetup';

export { PasskeySetup };
