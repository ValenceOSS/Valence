import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { ListNote } from '@ValenceLabs/core/components/ListNote/ListNote';
import { List } from '@ValenceLabs/core/components/List/List';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { Bin as BinIcon, Plus as PlusIcon } from '@keyline-icons/react';
import { Key as KeyIcon } from '@keyline-icons/react/duotone';
import { SecretShownOnce } from '@ValenceScreens/components/SecretShownOnce/SecretShownOnce';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { describeKeyLastUsed } from '@ValenceClient/account/describeKeyLastUsed';
import type { ApiKeyListProps } from './ApiKeyList.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const MASK = '••••••';

/**
 * An account's API keys as they are drawn once read: what a key is for, the one just made shown in
 * full once, a form to make another, and each key with its switch and a way to revoke it.
 *
 * @param keys - The account's keys.
 * @param made - The key just made, shown in full this once, if there is one.
 * @param hasCopied - Whether the key just made has been copied.
 * @param name - What the next key is for, as typed so far.
 * @param isMaking - Whether a key is being made.
 * @param onNameChange - Called with what the next key is for as it is typed.
 * @param onCreate - Called to make the next key.
 * @param onCopy - Called to copy the key just made.
 * @param onToggle - Called with a key to turn it on or off.
 * @param onAskRevoke - Called with a key the person wants to revoke, to ask them first.
 */
const ApiKeyList = ({
  keys,
  made,
  hasCopied,
  name,
  isMaking,
  onNameChange,
  onCreate,
  onCopy,
  onToggle,
  onAskRevoke,
}: ApiKeyListProps) => (
  <div className="flex flex-col gap-4">
    <ListNote>{say('screens.apiKeyPanel.aKeyLetsSomethingThatIs')}</ListNote>

    {made === null ? null : (
      <SecretShownOnce
        warning={say('screens.apiKeyPanel.copyNameNowItWillNotBeShownAgain', { name: made.name })}
        details={[{ id: 'key', name: null, value: made.key }]}
        copied={hasCopied ? 'key' : null}
        onCopy={onCopy}
      />
    )}

    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onCreate();
      }}
    >
      <Field label={say('screens.apiKeyPanel.whatIsThisKeyFor')} hideLabel>
        <Input
          value={name}
          placeholder={say('screens.apiKeyPanel.homeAssistant')}
          onValueChange={(next) => {
            onNameChange(next);
          }}
          end={
            <Button
              type="submit"
              variant="primary"
              size="sm"
              icon={PlusIcon}
              morph={false}
              loading={isMaking}
              disabled={name.trim() === ''}
            >
              {say('screens.apiKeyPanel.createKey')}
            </Button>
          }
        />
      </Field>
    </form>

    {keys.length === 0 ? (
      <EmptyState icon={KeyIcon} title={say('screens.apiKeyPanel.noKeysYet')} size="compact" />
    ) : (
      <List>
        {keys.map((key) => (
          <ListRow
            key={key.id}
            icon={KeyIcon}
            title={key.name}
            description={
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <code className="font-mono">
                  {key.start ?? ''}
                  {MASK}
                </code>
                <span>{describeKeyLastUsed(key.lastRequestAt)}</span>
                {key.enabled ? null : (
                  <Badge size="sm" tone="quiet">
                    {say('common.off')}
                  </Badge>
                )}
                {key.rateLimit === null ? null : (
                  <Badge size="sm" tone="outline">
                    {say('screens.apiKeyPanel.maxPerEverySecondsS', {
                      max: key.rateLimit.max.toString(),
                      everySeconds: key.rateLimit.everySeconds.toString(),
                    })}
                  </Badge>
                )}
                {key.permissions === null ? null : (
                  <Badge size="sm" tone="outline">
                    {key.permissions.length === 0
                      ? say('screens.apiKeyPanel.noPermissions')
                      : sayCount('common.count.permissions', key.permissions.length)}
                  </Badge>
                )}
              </span>
            }
            inline
          >
            <Switch
              label={
                key.enabled
                  ? say('common.turnNameOff', { name: key.name })
                  : say('common.turnNameOn', { name: key.name })
              }
              hideLabel
              checked={key.enabled}
              onCheckedChange={() => {
                onToggle(key);
              }}
            />

            <Button
              variant="ghost"
              size="sm"
              label={say('screens.apiKeyPanel.revokeName', { name: key.name })}
              onClick={() => {
                onAskRevoke(key);
              }}
              icon={BinIcon}
            />
          </ListRow>
        ))}
      </List>
    )}
  </div>
);

ApiKeyList.displayName = 'ApiKeyList';

export { ApiKeyList };
