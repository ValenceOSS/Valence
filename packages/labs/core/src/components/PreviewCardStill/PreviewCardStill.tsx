import type { PreviewCardStillProps } from '@ValenceLabs/core/components/PreviewCard/PreviewCard.types';

/** The picture or paused video at the top of a media preview card, with its own controls held in its corner. */
const PreviewCardStill = ({ src, alt = '', children }: PreviewCardStillProps) => (
  <div className="relative aspect-video overflow-hidden rounded-[var(--r,14px)] bg-panel-card [color-scheme:dark]">
    <img className="block size-full object-cover" src={src} alt={alt} />
    {children === undefined ? null : (
      <div className="absolute end-2.5 bottom-2.5 flex gap-1.5">{children}</div>
    )}
  </div>
);
PreviewCardStill.displayName = 'PreviewCardStill';

export { PreviewCardStill };
