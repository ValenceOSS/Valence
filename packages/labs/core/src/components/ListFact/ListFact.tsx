import type { ListFactProps } from '@ValenceLabs/core/components/List/List.types';

/** One fact in an information card: what it is, quietly at the start, and its value at the far end. */
const ListFact = ({ label, swatch, children }: ListFactProps) => (
  <div className="flex min-h-7 items-center justify-between gap-6 rounded-[calc(20px*var(--round))] px-2.5 py-1 text-[13px] font-medium">
    <span className="flex flex-none items-center gap-2 text-muted">
      {swatch === undefined ? null : (
        <span
          className="h-[3px] w-2.5 rounded-[999px] bg-(--swatch) [corner-shape:round]"
          aria-hidden="true"
          ref={(el) => {
            if (el !== null) el.style.setProperty('--swatch', swatch);
          }}
        />
      )}
      {label}
    </span>
    <span className="min-w-0 overflow-hidden text-end text-ellipsis whitespace-nowrap tabular-nums">
      {children}
    </span>
  </div>
);
ListFact.displayName = 'ListFact';

export { ListFact };
