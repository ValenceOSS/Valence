import { useEffect, useState } from 'react';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogCover } from '@ValenceLabs/core/components/DialogCover/DialogCover';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { artworkUrl } from '@ValenceClient/library/artworkUrl';
import { titleLogoUrl } from '@ValenceClient/library/titleLogoUrl';
import { TitleLogo } from '@ValenceScreens/components/TitleLogo/TitleLogo';
import { ShareLinkReady } from '@ValenceScreens/components/ShareDialog/components/ShareLinkReady/ShareLinkReady';
import { SHARE_CAPS } from '@ValenceClient/sharing/SHARE_CAPS';
import { SHARE_LASTS } from '@ValenceClient/sharing/SHARE_LASTS';
import { newShareFor } from '@ValenceClient/sharing/newShareFor';
import { createShare, shareAddress } from '@ValenceClient/sharing/fetchShares';
import { bookCoverUrl } from '@ValenceClient/books/fetchBooks';
import type { ShareDialogProps } from './ShareDialog.types';
import { say } from '@ValenceI18n/say';

/**
 * One setting of the share, chosen from a short list.
 *
 * @param label - What is being chosen.
 * @param value - What is chosen now.
 * @param options - What may be chosen.
 * @param onSelect - Told what was chosen.
 * @returns A row with the choice at its end.
 */
const ShareChoice = ({
  label,
  value,
  options,
  onSelect,
}: {
  label: string;
  value: string;
  options: readonly { id: string; label: string }[];
  onSelect: (id: string) => void;
}) => (
  <ListRow title={label}>
    <Select
      aria-label={label}
      size="sm"
      value={value}
      onValueChange={(next) => {
        if (next !== null) {
          onSelect(next);
        }
      }}
      className="w-56"
    >
      {options.map((option) => (
        <SelectItem key={option.id} value={option.id}>
          {option.label}
        </SelectItem>
      ))}
    </Select>
  </ListRow>
);

ShareChoice.displayName = 'ShareChoice';

/**
 * Hands out a link to something, and shows it once. The token is shown here and nowhere else ever
 * again — the server keeps only a hash of it — so this is the one moment it can be copied.
 *
 * The two ways a link can end are offered together and mean different things: "available this
 * weekend" and "one watch only" are both reasonable, and where both are set whichever runs out first
 * ends it.
 *
 * A programme is shared as a programme and nothing else. Opened from an episode there is a choice,
 * because an episode genuinely belongs to both; opened from the programme itself there is nothing to
 * choose, and offering "just this episode" would mean the one the catalogue happened to pick.
 *
 * What is being shared is still said either way. A row with nothing to choose is not a row worth
 * removing: somebody handing out a whole programme should be told that is what they are doing before
 * they press, rather than inferring it from which dialog they happened to open.
 *
 * @param subject - What is being shared, or null while the dialog is shut.
 * @param isOpen - Whether the dialog is showing.
 * @param onClose - Told when it was dismissed.
 * @param origin - Where this server is reachable, which the link is written against.
 */
const ShareDialog = ({ subject, isOpen, onClose, origin }: ShareDialogProps) => {
  const [lasts, setLasts] = useState<string>('7');
  const [cap, setCap] = useState<string>('any');
  const [kind, setKind] = useState<'item' | 'series'>('item');
  const [link, setLink] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [isUnlettered, setIsUnlettered] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setLink(null);
    setRefusal(null);
    setIsCopied(false);
    setIsUnlettered(false);
    setKind('item');
  }, [isOpen, subject]);

  const media = subject?.kind === 'item' ? subject.media : null;
  const isEpisode = media !== null && media.seriesId !== null;

  const named =
    subject?.kind === 'series'
      ? subject.title
      : subject?.kind === 'book'
        ? subject.book.title
        : (media?.seriesTitle ?? media?.title ?? 'this');

  const backdrop =
    subject?.kind === 'book'
      ? subject.book.hasCover
        ? bookCoverUrl(subject.book.id)
        : null
      : media === null
        ? null
        : media.hasBackdrop
          ? artworkUrl(media.id, 'backdrop')
          : media.hasPoster
            ? artworkUrl(media.id, 'poster')
            : null;

  const isLettered = media !== null && media.hasLogo && !isUnlettered;

  const hand = async () => {
    if (subject === null) {
      return;
    }

    setIsWorking(true);
    setRefusal(null);

    const made = await createShare(
      newShareFor(subject, { lasts, cap, isWholeProgramme: kind === 'series' }, Date.now()),
    );

    setIsWorking(false);

    if (made === null) {
      setRefusal(say('common.thatCouldNotBeSharedYou'));

      return;
    }

    setLink(shareAddress(made.token, origin ?? window.location.origin));
  };

  return (
    <Dialog
      label={say('common.share')}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      size="cover"
    >
      <DialogCover {...(backdrop === null ? {} : { src: backdrop })}>
        {isLettered ? (
          <TitleLogo
            src={titleLogoUrl(media.id)}
            alt=""
            className="max-h-16 w-auto max-w-[60%] object-contain drop-shadow-lg"
            onError={() => {
              setIsUnlettered(true);
            }}
          />
        ) : null}
      </DialogCover>

      <DialogHeader close closeLabel={say('common.close')}>
        <DialogTitle>{named}</DialogTitle>
        <DialogSubtitle>
          {subject?.kind === 'book'
            ? say('screens.shareDialog.onlyThisBookAndYouCan')
            : say('screens.shareDialog.onlyWhatYouShareAndYou')}
        </DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        {link === null ? (
          <div className="flex flex-col gap-3 text-start">
            <List>
              {subject?.kind === 'series' || subject?.kind === 'book' ? (
                <ListRow title={say('common.whatToShare')}>
                  <span className="text-sm font-medium text-text">
                    {subject.kind === 'book'
                      ? say('screens.shareDialog.theWholeBook')
                      : say('common.theWholeProgramme')}
                  </span>
                </ListRow>
              ) : null}

              {isEpisode ? (
                <ShareChoice
                  label={say('common.whatToShare')}
                  value={kind}
                  options={[
                    { id: 'item', label: say('common.justThisEpisode') },
                    { id: 'series', label: say('common.theWholeProgramme') },
                  ]}
                  onSelect={(chosen) => {
                    setKind(chosen === 'series' ? 'series' : 'item');
                  }}
                />
              ) : null}

              <ShareChoice
                label={say('common.lasts')}
                value={lasts}
                options={SHARE_LASTS}
                onSelect={setLasts}
              />

              <ShareChoice
                label={
                  subject?.kind === 'book'
                    ? say('screens.shareDialog.whoCanRead')
                    : say('screens.shareDialog.whoCanWatch')
                }
                value={cap}
                options={SHARE_CAPS}
                onSelect={setCap}
              />
            </List>

            {refusal === null ? null : (
              <p role="alert" className="text-sm text-error">
                {refusal}
              </p>
            )}
          </div>
        ) : (
          <div className="text-start">
            <ShareLinkReady
              link={link}
              isCopied={isCopied}
              onCopy={() => {
                void navigator.clipboard.writeText(link).then(() => {
                  setIsCopied(true);
                });
              }}
            />
          </div>
        )}
      </DialogContent>

      {link === null ? (
        <DialogFooter
          dismiss={{ label: say('common.cancel'), onChoose: onClose }}
          confirm={{
            label: say('common.makeALink'),
            onChoose: () => {
              void hand();
            },
            loading: isWorking,
          }}
        />
      ) : null}
    </Dialog>
  );
};

ShareDialog.displayName = 'ShareDialog';

export { ShareDialog };
