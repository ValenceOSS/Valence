import { Check as CheckIcon, Copy as CopyIcon } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { say } from '@ValenceI18n/say';
import type { ShareLinkReadyProps } from './ShareLinkReady.types';

/**
 * A share link once it is made: the one time it is shown, and a button that copies it.
 *
 * @param link - The address somebody else opens.
 * @param isCopied - Whether it has been copied already.
 * @param onCopy - Told to copy it.
 */
const ShareLinkReady = ({ link, isCopied, onCopy }: ShareLinkReadyProps) => (
  <div className="flex flex-col gap-3 pt-2">
    <p className="text-sm text-muted">{say('screens.shareDialog.copyItNowThisIsThe')}</p>

    <Field label={say('common.shareLink')}>
      <Input
        value={link}
        readOnly
        code
        onFocus={(event) => {
          event.currentTarget.select();
        }}
      />
    </Field>

    <Button
      variant="primary"
      className="self-end"
      icon={isCopied ? CheckIcon : CopyIcon}
      onClick={onCopy}
    >
      {isCopied ? say('common.copied') : say('common.copyLink')}
    </Button>
  </div>
);

ShareLinkReady.displayName = 'ShareLinkReady';

export { ShareLinkReady };
