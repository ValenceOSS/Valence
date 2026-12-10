import { Pause as PauseFilledIcon, Play as PlayFilledIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { cn } from '@ValenceUI/cn';
import { Icon } from '@ValenceUI/Icon';
import { usePreview } from '@ValenceClient/music/usePreview';
import { say } from '@ValenceI18n/say';
import type { PreviewButtonProps } from './PreviewButton.types';

const RING =
  'absolute inset-0 rounded-full [mask:radial-gradient(farthest-side,transparent_calc(100%-1.5px),#000_calc(100%-1.5px))]';

/**
 * A song's Preview button, playing a short preview of it in place of the music, with a ring
 * round its mark that fills as the preview plays; nothing at all where the song has no preview.
 *
 * @param src - Where the preview plays from, or nothing.
 * @param title - The song, for anybody who cannot see the button.
 * @param className - Where it sits.
 */
const PreviewButton = ({ src, title, className }: PreviewButtonProps) => {
  const preview = usePreview(src);

  if (!preview.isAvailable) {
    return null;
  }

  return (
    <Button
      variant="soft"
      size="sm"
      isPill
      label={
        preview.isPlaying
          ? say('screens.previewButton.stopThePreviewOf', { title })
          : say('screens.previewButton.playAPreviewOf', { title })
      }
      isActive={preview.isPlaying}
      className={cn('shrink-0', className)}
      onClick={(event) => {
        event.stopPropagation();
        preview.toggle();
      }}
    >
      <span className="relative flex size-[1.375rem] items-center justify-center">
        {preview.isPlaying ? (
          <>
            <span aria-hidden className={cn(RING, 'bg-current opacity-20')} />
            <span
              aria-hidden
              className={RING}
              style={{
                background: `conic-gradient(currentColor ${preview.progress.toString()}turn, transparent 0)`,
              }}
            />
          </>
        ) : null}
        <Icon of={preview.isPlaying ? PauseFilledIcon : PlayFilledIcon} size={8} />
      </span>
      {say('screens.adminArea.mediaTitlePage.showInTheApp')}
    </Button>
  );
};

PreviewButton.displayName = 'PreviewButton';

export { PreviewButton };
