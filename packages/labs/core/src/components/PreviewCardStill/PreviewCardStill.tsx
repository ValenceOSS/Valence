import type { PreviewCardStillProps } from '@ValenceLabs/core/components/PreviewCard/PreviewCard.types';
import '@ValenceLabs/core/components/PreviewCard/preview-card.css';

/** The picture or paused video at the top of a media preview card, with its own controls held in its corner. */
const PreviewCardStill = ({ src, alt = '', children }: PreviewCardStillProps) => (
  <div className="v-preview-still">
    <img className="v-preview-still-image" src={src} alt={alt} />
    {children === undefined ? null : <div className="v-preview-still-controls">{children}</div>}
  </div>
);
PreviewCardStill.displayName = 'PreviewCardStill';

export { PreviewCardStill };
