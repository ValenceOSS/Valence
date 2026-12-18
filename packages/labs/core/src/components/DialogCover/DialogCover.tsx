import type { DialogCoverProps } from '@ValenceLabs/core/components/Dialog/Dialog.types';

/** The picture across the top of a cover dialog, from edge to edge and fading into the dialog below it, with anything laid over it such as floating marks. */
const DialogCover = ({ src, alt = '', tint, children }: DialogCoverProps) => (
  <div
    className="v-dialog-cover"
    ref={(el) => (tint === undefined ? undefined : el?.style.setProperty('--cover-tint', tint))}
  >
    {src === undefined ? null : (
      <img className="v-dialog-cover-img" src={src} alt={alt} draggable={false} />
    )}
    {children === undefined ? null : (
      <div className="v-dialog-cover-art" aria-hidden="true">
        {children}
      </div>
    )}
  </div>
);
DialogCover.displayName = 'DialogCover';

export { DialogCover };
