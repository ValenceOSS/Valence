import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { Bin as BinIcon, Lock as LockIcon, Plus as PlusIcon } from '@keyline-icons/react';
import { Badge } from '@ValenceUI/Badge';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { TextField } from '@ValenceUI/TextField';
import { Tooltip } from '@ValenceUI/Tooltip';
import { revealTransition } from '@ValenceUI/animations/reveal';
import { readOrigin } from '@ValenceCore/network/readOrigin';
import { say } from '@ValenceI18n/say';
import type { OriginListProps } from './OriginList.types';

/**
 * The addresses Valence accepts sign-ins from, each removable, with the ones worth adding offered as
 * buttons and a field for typing any other. Addresses the server's environment names are listed
 * first behind a lock, and cannot be removed here, since removing them would change nothing.
 *
 * @param origins - The addresses that can be changed here.
 * @param onOriginsChange - Told as they change.
 * @param suggestedOrigins - The addresses worth offering.
 * @param configuredOrigins - The addresses the environment names.
 * @param browserOrigin - The address this browser reached Valence on, which is marked.
 * @param isDisabled - Whether the list is held still, as it is while it is being saved.
 */
const OriginList = ({
  origins,
  onOriginsChange,
  suggestedOrigins = [],
  configuredOrigins = [],
  browserOrigin = null,
  isDisabled = false,
}: OriginListProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const [typed, setTyped] = useState('');
  const [typedProblem, setTypedProblem] = useState<string | null>(null);
  const changeable = origins.filter((origin) => !configuredOrigins.includes(origin));
  const shown = [...configuredOrigins, ...changeable];
  const unused = suggestedOrigins.filter((origin) => !shown.includes(origin));

  const add = () => {
    const origin = readOrigin(typed);

    if (origin === null) {
      setTypedProblem(say('screens.originList.eachOriginMustBeAFull'));

      return;
    }

    setTypedProblem(null);
    setTyped('');

    if (!shown.includes(origin)) {
      onOriginsChange([...origins, origin]);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col overflow-hidden rounded-xl bg-[var(--surface-hover)]">
        <AnimatePresence initial={false}>
          {shown.map((origin) => (
            <motion.li
              key={origin}
              layout="position"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={revealTransition(prefersReducedMotion)}
              className="border-b border-[var(--surface-line)] last:border-b-0"
            >
              <div className="flex min-h-9 items-center gap-3 py-1.5 ps-4 pe-1.5">
                <span className="min-w-0 flex-1 truncate text-sm tabular-nums text-text">
                  {origin}
                </span>

                {origin === browserOrigin ? (
                  <Badge size="sm" tone="quiet">
                    {say('screens.originList.thisBrowser')}
                  </Badge>
                ) : null}

                {configuredOrigins.includes(origin) ? (
                  <Tooltip label={say('screens.originList.setByTheEnvironment')}>
                    <span className="flex size-6 shrink-0 items-center justify-center text-text-muted">
                      <Icon of={LockIcon} size={14} />
                      <span className="sr-only">
                        {say('screens.originList.setByTheEnvironment')}
                      </span>
                    </span>
                  </Tooltip>
                ) : (
                  <Button
                    variant="ghost"
                    size="xs"
                    isIconOnly
                    label={say('screens.originList.stopTrustingOrigin', { origin })}
                    disabled={isDisabled}
                    onClick={() => {
                      onOriginsChange(origins.filter((held) => held !== origin));
                    }}
                  >
                    <Icon of={BinIcon} size={16} />
                  </Button>
                )}
              </div>
            </motion.li>
          ))}
        </AnimatePresence>

        {shown.length === 0 ? (
          <li className="px-4 py-3 text-sm text-text-muted">
            {say('screens.originList.enterAtLeastOneOrigin')}
          </li>
        ) : null}
      </ul>

      {unused.length === 0 ? null : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-text-muted">{say('screens.originList.suggested')}</span>

          {unused.map((origin) => (
            <Button
              key={origin}
              variant="secondary"
              size="xs"
              isPill
              disabled={isDisabled}
              onClick={() => {
                onOriginsChange([...origins, origin]);
              }}
            >
              <Icon of={PlusIcon} size={14} />
              {origin}
            </Button>
          ))}
        </div>
      )}

      <form
        noValidate
        className="flex items-start gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
      >
        <TextField
          label={say('screens.originList.addAnotherAddress')}
          isLabelHidden
          type="url"
          value={typed}
          onValueChange={(value) => {
            setTyped(value);
            setTypedProblem(null);
          }}
          placeholder={say('screens.originList.originExample')}
          disabled={isDisabled}
          className="min-w-0 flex-1"
          descriptionPlacement="below"
          {...(typedProblem === null ? {} : { error: typedProblem })}
        />

        <Button type="submit" variant="secondary" disabled={isDisabled || typed.trim() === ''}>
          <Icon of={PlusIcon} size={16} />
          {say('common.add')}
        </Button>
      </form>
    </div>
  );
};

OriginList.displayName = 'OriginList';

export { OriginList };
