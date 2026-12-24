import { useLayoutEffect, useRef, useState } from 'react';
import { Alert } from '@ValenceLabs/core/components/Alert/Alert';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { cn } from '@ValenceLabs/core/functions/cn';
import { MarkedText } from '@ValenceScreens/components/MarkedText/MarkedText';
import type { AlertTone } from '@ValenceLabs/core/components/Alert/Alert.types';
import type { AnnouncementSeverity } from '@ValenceContracts/schemas/Announcement';
import type { AnnouncementNoticeProps } from './AnnouncementNotice.types';
import { say } from '@ValenceI18n/say';

const CLAMP_REMS = 5.5;

const TONES: Readonly<Record<AnnouncementSeverity, AlertTone>> = {
  info: 'quiet',
  warning: 'warning',
  critical: 'error',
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
    <div className="w-full rounded-[calc(16px*var(--round))] bg-surface shadow-(--shadow-raise)">
      <Alert
        title={say('screens.announcementBanner.announcement')}
        tone={TONES[severity]}
        {...(onDismiss === undefined
          ? {}
          : { action: { label: say('common.dismiss'), onPress: onDismiss } })}
      >
        <span
          className={cn('flex flex-col items-start break-words', isPlaceholder && 'text-muted')}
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
              size="xs"
              className="mt-1"
              onClick={() => {
                setIsOpen((open) => !open);
              }}
            >
              {isOpen ? say('screens.announcementNotice.showLess') : say('common.showMore')}
            </Button>
          ) : null}
        </span>
      </Alert>
    </div>
  );
};

AnnouncementNotice.displayName = 'AnnouncementNotice';

export { AnnouncementNotice };
