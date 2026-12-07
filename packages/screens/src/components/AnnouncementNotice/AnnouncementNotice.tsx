import { useLayoutEffect, useRef, useState } from 'react';
import { X as XIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Callout } from '@ValenceUI/Callout';
import { cn } from '@ValenceUI/cn';
import { Icon } from '@ValenceUI/Icon';
import { MarkedText } from '@ValenceScreens/components/MarkedText/MarkedText';
import type { CalloutTone } from '@ValenceUI/Callout.types';
import type { AnnouncementSeverity } from '@ValenceContracts/schemas/Announcement';
import type { AnnouncementNoticeProps } from './AnnouncementNotice.types';
import { say } from '@ValenceI18n/say';

const CLAMP_REMS = 5.5;

const TONES: Readonly<Record<AnnouncementSeverity, CalloutTone>> = {
  info: 'quiet',
  warning: 'warning',
  critical: 'danger',
};

/**
 * An announcement as everybody sees it: framed, in the colour of how serious it is, with what it
 * says beneath its heading. Drawn by the banner held over every page and by the administrator's card
 * that writes one, so what is previewed there is what goes up.
 *
 * @param severity - How serious it is, which decides its colour.
 * @param text - What it says, its line breaks kept and its formatting drawn.
 * @param onDismiss - Puts it away, where it can be; without it there is no button to.
 * @param isPlaceholder - Whether the text is only an example of what might be written, drawn quieter.
 *
 * A long one shows its first few lines, fading out, with a way to read the rest and fold it again,
 * so an announcement never covers the page it sits over — the player included.
 */
const AnnouncementNotice = ({
  severity,
  text,
  onDismiss,
  isPlaceholder = false,
}: AnnouncementNoticeProps) => {
  const body = useRef<HTMLSpanElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLong, setIsLong] = useState(false);

  useLayoutEffect(() => {
    const held = body.current;

    if (held === null) {
      return undefined;
    }

    const measure = () => {
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

      setIsLong(held.scrollHeight > CLAMP_REMS * rem + 1);
    };

    measure();

    if (!('ResizeObserver' in window)) {
      return undefined;
    }

    const watching = new ResizeObserver(measure);

    watching.observe(held);

    return () => {
      watching.disconnect();
    };
  }, [text]);

  return (
    <div className="w-full rounded-xl bg-[var(--frame-panel)] shadow-[var(--shadow-overlay)]">
      <Callout
        title={say('screens.announcementBanner.announcement')}
        tone={TONES[severity]}
        className="rounded-xl"
        {...(onDismiss === undefined
          ? {}
          : {
              action: (
                <Button
                  variant="ghost"
                  size="sm"
                  isIconOnly
                  label={say('common.dismiss')}
                  onClick={onDismiss}
                >
                  <Icon of={XIcon} size={16} />
                </Button>
              ),
            })}
      >
        <span
          className={cn(
            'flex flex-col items-start break-words',
            isPlaceholder && 'text-text-muted',
          )}
        >
          <span
            ref={body}
            className={cn(
              '-my-1 block w-full overflow-hidden py-1',
              isOpen ? '' : 'max-h-[5.5rem]',
              isLong && !isOpen
                ? '[mask-image:linear-gradient(to_bottom,black_55%,transparent)]'
                : '',
            )}
          >
            <MarkedText text={text} />
          </span>
          {isLong ? (
            <Button
              variant="link"
              size="none"
              className="mt-1 text-xs"
              onClick={() => {
                setIsOpen((open) => !open);
              }}
            >
              {isOpen ? say('screens.announcementNotice.showLess') : say('common.showMore')}
            </Button>
          ) : null}
        </span>
      </Callout>
    </div>
  );
};

AnnouncementNotice.displayName = 'AnnouncementNotice';

export { AnnouncementNotice };
