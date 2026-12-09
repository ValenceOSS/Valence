import { useState } from 'react';
import { Link as LinkIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { PopoverPanel } from '@ValenceUI/PopoverPanel';
import { TextField } from '@ValenceUI/TextField';
import { isWebAddress } from '@ValenceCore/functions/isWebAddress';
import { say } from '@ValenceI18n/say';
import type { LinkPanelProps } from './LinkPanel.types';

const SCHEME = /^[a-z][a-z\d+.-]*:/iu;

const HOST_AND_PORT = /^(?:localhost|[^\s/:?#]+\.[^\s/:?#]+):\d+(?:[/?#]|$)/iu;

/**
 * The link button in a message editor's toolbar and the small panel it opens, where the web
 * address the chosen words link to is typed. An address typed without its `https://` is given one,
 * even one that starts with a server's name and port, so long as the name is `localhost` or has a
 * dot in it; any other word before a colon is taken as the kind of address it is. Where nothing is
 * chosen the address goes in as a link of its own, and where the words already link somewhere the
 * panel opens on that address, to change it or remove the link. Enter adds it, as the button does,
 * and nothing is added until what is typed is a web page.
 *
 * @param editor - The editor the link goes into.
 * @param href - Where the words at the cursor link to now, if anywhere.
 * @param disabled - Whether the editor is shut for now.
 */
const LinkPanel = ({ editor, href, disabled = false }: LinkPanelProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [address, setAddress] = useState('');
  const typed = address.trim();
  const full =
    typed === '' || (SCHEME.test(typed) && !HOST_AND_PORT.test(typed)) ? typed : `https://${typed}`;
  const isAddress = isWebAddress(full);

  const add = () => {
    if (!isAddress) {
      return;
    }

    if (editor.state.selection.empty && href === null) {
      editor
        .chain()
        .focus()
        .insertContent({
          type: 'text',
          text: full,
          marks: [{ type: 'link', attrs: { href: full } }],
        })
        .run();
    } else {
      editor.chain().focus().extendMarkRange('link').setMark('link', { href: full }).run();
    }

    setIsOpen(false);
  };

  return (
    <PopoverPanel
      label={say('screens.adminArea.announcementCard.addALink')}
      trigger={<Icon of={LinkIcon} size={15} />}
      triggerLook="smallIcon"
      align="end"
      isDisabled={disabled}
      isOpen={isOpen}
      onOpenChange={(next) => {
        if (next) {
          setAddress(href ?? '');
        }

        setIsOpen(next);
      }}
    >
      <div className="flex w-72 flex-col gap-3 p-3">
        <TextField
          label={say('ui.richTextField.linkAddress')}
          type="url"
          value={address}
          onValueChange={setAddress}
          placeholder={say('ui.richTextField.linkAddressExample')}
          hasFocusOnMount
          descriptionPlacement="below"
          {...(typed === '' || isAddress
            ? {}
            : { error: say('screens.adminArea.webhooksPanel.thatIsntAWebAddressIt') })}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              add();
            }
          }}
        />
        <div className="flex justify-end gap-2">
          {href === null ? null : (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                editor.chain().focus().extendMarkRange('link').unsetMark('link').run();
                setIsOpen(false);
              }}
            >
              {say('ui.richTextField.removeLink')}
            </Button>
          )}
          <Button variant="confirm" size="sm" disabled={!isAddress} onClick={add}>
            {href === null ? say('ui.richTextField.addLink') : say('ui.richTextField.saveLink')}
          </Button>
        </div>
      </div>
    </PopoverPanel>
  );
};

LinkPanel.displayName = 'LinkPanel';

export { LinkPanel };
