import { useState, type ReactNode } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import type { ShareBarProps } from './ShareBar.types';
import './share-bar.css';

const PERCENT = new Intl.NumberFormat(undefined, {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Writes a share as a percentage to one place, with anything above nothing but too small to show written as under a tenth of a percent. */
const percent = (share: number) => (share > 0 && share < 0.0005 ? '<0.1%' : PERCENT.format(share));

type Row = {
  id: string;
  label: string;
  amount: number;
  shade: number;
  colour?: string | undefined;
  icon?: Glyph | undefined;
  about?: ReactNode | undefined;
  onOpen?: (() => void) | undefined;
};

/** How a whole is shared out: a headline, a line telling the part pointed at (the largest until one is), a thin bar split between the parts with the pointed one lit, and a key of each part and its amount, the room left after them shown last. Parts take their own colours and icons, or shades of the accent from the largest down. */
const ShareBar = ({
  label,
  parts,
  total,
  restLabel = 'Free',
  restIcon,
  restAbout,
  format = (_, share) => percent(share),
  headline,
  about = (share) => `${percent(share)} of the whole.`,
  action,
  columns = 1,
  empty = 'Nothing to show yet.',
  className,
}: ShareBarProps) => {
  const [pointed, setPointed] = useState<string | null>(null);
  const used = parts.reduce((sum, p) => sum + p.amount, 0);
  const whole = Math.max(1, total ?? used);
  const rest = total === undefined ? 0 : Math.max(0, total - used);
  const rows: Row[] = [
    ...parts.map((p, at) => ({ ...p, id: p.id ?? p.label, shade: at })),
    ...(rest > 0
      ? [
          {
            id: '__rest',
            label: restLabel,
            amount: rest,
            shade: -1,
            colour: 'var(--share-rest)',
            icon: restIcon,
            about: restAbout,
          },
        ]
      : []),
  ];
  const top = parts[0];
  const head =
    headline === false
      ? null
      : (headline ??
        (top === undefined
          ? null
          : { value: format(top.amount, top.amount / whole), caption: top.label }));
  const shown = rows.find((row) => row.id === pointed) ?? rows[0];
  const lit = pointed ?? shown?.id ?? null;
  const telling = parts.some((p) => p.icon !== undefined || p.colour !== undefined);
  const point = (id: string | null) => () => setPointed(id);
  const mark = (row: Row) =>
    row.icon === undefined ? (
      <span
        className="v-share-dot"
        data-shade={row.colour === undefined ? row.shade : undefined}
        style={row.colour === undefined ? undefined : { background: row.colour }}
        aria-hidden="true"
      />
    ) : (
      <row.icon className="v-share-icon" style={{ color: row.colour }} aria-hidden="true" />
    );
  return (
    <figure
      className={['v-share', className].filter(Boolean).join(' ')}
      data-lit={telling || undefined}
    >
      {top === undefined ? (
        <p className="v-share-empty">{empty}</p>
      ) : (
        <>
          {head === null && action === undefined ? null : (
            <div className="v-share-top">
              <div className="v-share-told">
                {head === null ? null : (
                  <p className="v-share-head">
                    <span className="v-share-value">{head.value}</span>
                    {head.caption === undefined ? null : (
                      <span className="v-share-caption">{head.caption}</span>
                    )}
                  </p>
                )}
                {!telling || shown === undefined ? null : (
                  <p className="v-share-line" aria-live="polite">
                    {mark(shown)}
                    <span className="v-share-line-name">{shown.label}</span>
                    <span className="v-share-line-amount">
                      {format(shown.amount, shown.amount / whole)}
                    </span>
                    <span className="v-share-line-about">
                      {shown.about ?? about(shown.amount / whole)}
                    </span>
                  </p>
                )}
              </div>
              {action}
            </div>
          )}
          <div className="v-share-bar" aria-hidden="true" onPointerLeave={point(null)}>
            {rows.map((row) => (
              <span
                key={row.id}
                data-shade={row.colour === undefined ? row.shade : undefined}
                data-lit={telling ? row.id === lit || undefined : undefined}
                style={{
                  width: `${(row.amount / whole) * 100}%`,
                  ...(row.colour === undefined ? {} : { '--part': row.colour }),
                }}
                onPointerEnter={telling ? point(row.id) : undefined}
              />
            ))}
          </div>
          <ul className="v-share-key" data-columns={columns} aria-label={label}>
            {rows.map((row) => (
              <li key={row.id}>
                {telling ? (
                  <Button
                    variant="plain"
                    className="v-share-row"
                    data-lit={row.id === lit || undefined}
                    onClick={row.onOpen}
                    onPointerEnter={point(row.id)}
                    onPointerLeave={point(null)}
                    onFocus={point(row.id)}
                    onBlur={point(null)}
                  >
                    {mark(row)}
                    <span className="v-share-name">{row.label}</span>
                    <span className="v-share-amount">{format(row.amount, row.amount / whole)}</span>
                  </Button>
                ) : (
                  <>
                    {mark(row)}
                    <span className="v-share-name">{row.label}</span>
                    <span className="v-share-amount">{format(row.amount, row.amount / whole)}</span>
                  </>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </figure>
  );
};
ShareBar.displayName = 'ShareBar';

export { ShareBar };
