import type { DialogCoverProps } from '@ValenceLabs/core/components/Dialog/Dialog.types';

/** The picture across the top of a cover dialog, from edge to edge and fading into the dialog below it, with anything laid over it such as floating marks. */
const DialogCover = ({ src, alt = '', tint, children }: DialogCoverProps) => (
  <div
    className="relative h-[220px] flex-none overflow-hidden [background:var(--cover-tint,linear-gradient(160deg,color-mix(in_oklab,var(--color-periwinkle)_70%,var(--color-raised)),color-mix(in_oklab,var(--color-coral)_35%,var(--color-raised))))] after:pointer-events-none after:absolute after:inset-0 after:bg-[linear-gradient(to_bottom,transparent_35%,var(--color-raised))]"
    ref={(el) => (tint === undefined ? undefined : el?.style.setProperty('--cover-tint', tint))}
  >
    {src === undefined ? null : (
      <img
        className="absolute inset-0 size-full animate-[v-cover-settle_0.7s_var(--ease-out)_both] object-cover motion-reduce:animate-none"
        src={src}
        alt={alt}
        draggable={false}
      />
    )}
    {children === undefined ? null : (
      <div className="absolute inset-0 z-1 grid place-items-center" aria-hidden="true">
        {children}
      </div>
    )}
  </div>
);
DialogCover.displayName = 'DialogCover';

export { DialogCover };
