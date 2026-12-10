import { Pause as PauseFilledIcon, Play as PlayFilledIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { cn } from '@ValenceUI/cn';
import { Icon } from '@ValenceUI/Icon';
import { usePreview } from '@ValenceClient/music/usePreview';
import { say } from '@ValenceI18n/say';
import type { PreviewButtonProps } from './PreviewButton.types';

const RING =
  'absolute inset-0 rounded-full [mask:radial-gradient(farthest-side,transparent_calc(100%-1.5px),#000_calc(100%-1.5px))]';

const RING_EDGE = { cover: 'size-[1.875rem]', number: 'size-[1.625rem]' } as const;

const OVER = {
  cover: 'absolute inset-0 rounded-[inherit] bg-scrim/60 text-on-scrim',
  number:
    'absolute inset-0 m-auto size-8 rounded-full bg-[var(--surface-active)] text-text shadow-[var(--shadow-lifted)]',
} as const;

/**
 * A song's preview, played in place of the music from a mark laid over its cover or its number, as
 * a song's own play mark is: it shows while the pointer or focus is on the song's row and stays
 * while the preview plays, a ring round it filling as it does. Nothing is drawn where the song has
 * no preview, leaving the cover or number as it was.
 *
 * @param src - Where the preview plays from, or nothing.
 * @param title - The song, for anybody who cannot see the mark.
 * @param over - Whether it lies over the song's cover or its number.
 */
const PreviewButton = ({ src, title, over }: PreviewButtonProps) => {
  const preview = usePreview(src);

  if (!preview.isAvailable) {
    return null;
  }

  return (
    <Button
      variant="bare"
      size="none"
      hasTooltip={false}
      label={
        preview.isPlaying
          ? say('screens.previewButton.stopThePreviewOf', { title })
          : say('screens.previewButton.playAPreviewOf', { title })
      }
      isActive={preview.isPlaying}
      className={cn(
        'flex items-center justify-center transition-opacity duration-150',
        OVER[over],
        preview.isPlaying
          ? 'opacity-100'
          : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100',
      )}
      onClick={(event) => {
        event.stopPropagation();
        preview.toggle();
      }}
    >
      <span className={cn('relative flex items-center justify-center', RING_EDGE[over])}>
        {preview.isPlaying ? (
          <>
            <span aria-hidden className={cn(RING, 'bg-current opacity-25')} />
            <span
              aria-hidden
              className={RING}
              style={{
                background: `conic-gradient(currentColor ${preview.progress.toString()}turn, transparent 0)`,
              }}
            />
          </>
        ) : null}
        <Icon of={preview.isPlaying ? PauseFilledIcon : PlayFilledIcon} size={10} />
      </span>
    </Button>
  );
};

PreviewButton.displayName = 'PreviewButton';

export { PreviewButton };
