import { ArrowLeft as ArrowLeftIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { say } from '@ValenceI18n/say';
import type { AccountPageHeadProps } from './AccountPageHead.types';

/**
 * The head of an account page, as the phone heads its own: the page's name large, with a quieter
 * line under it saying what the page holds, and a way back where the list is not beside it.
 *
 * @param title - The page's name.
 * @param detail - What the page holds, or nothing where the name says enough.
 * @param onBack - Told to go back to the list; without it there is no way back to show.
 */
const AccountPageHead = ({ title, detail, onBack }: AccountPageHeadProps) => (
  <header className="flex shrink-0 flex-col gap-1 pe-14 ps-6 pt-6 pb-5">
    {onBack === undefined ? null : (
      <Button
        variant="ghost"
        size="sm"
        isIconOnly
        label={say('common.back')}
        onClick={onBack}
        className="-ms-2 mb-2 self-start"
      >
        <Icon of={ArrowLeftIcon} size={16} />
      </Button>
    )}

    <h2 className="truncate text-3xl font-bold tracking-tight text-text">{title}</h2>

    {detail === null ? null : <p className="text-sm font-medium text-text/80">{detail}</p>}
  </header>
);

AccountPageHead.displayName = 'AccountPageHead';

export { AccountPageHead };
