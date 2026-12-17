import type { ListFactProps } from '@ValenceLabs/core/components/List/List.types';

/** One fact in an information card: what it is, quietly at the start, and its value at the far end. */
const ListFact = ({ label, swatch, children }: ListFactProps) => (
  <div className="v-list-fact">
    <span className="v-list-fact-label">
      {swatch === undefined ? null : (
        <span
          className="v-list-swatch"
          aria-hidden="true"
          ref={(el) => {
            if (el !== null) el.style.setProperty('--swatch', swatch);
          }}
        />
      )}
      {label}
    </span>
    <span className="v-list-fact-value">{children}</span>
  </div>
);
ListFact.displayName = 'ListFact';

export { ListFact };
