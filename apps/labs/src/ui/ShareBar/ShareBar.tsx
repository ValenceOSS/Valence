import type { ShareBarProps } from './ShareBar.types';
import './share-bar.css';

const PERCENT = new Intl.NumberFormat(undefined, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Writes a share as a percentage to one place, with anything above nothing but too small to show written as under a tenth of a percent. */
const percent = (share: number) => (share > 0 && share < 0.0005 ? '<0.1%' : PERCENT.format(share));

/** How a whole is shared out: the largest part told big, a bar split between the parts in shades of the accent from the largest down, and a key with each part's amount, the room left after them shown last in grey. */
const ShareBar = ({ label, parts, total, restLabel = 'Free', format = (_, share) => percent(share), headline, empty = 'Nothing to show yet.', className }: ShareBarProps) => {
  const used = parts.reduce((sum, p) => sum + p.amount, 0);
  const whole = Math.max(1, total ?? used);
  const rest = total === undefined ? 0 : Math.max(0, total - used);
  const rows = [...parts.map((p, at) => ({ ...p, shade: at })), ...(rest > 0 ? [{ label: restLabel, amount: rest, shade: -1 }] : [])];
  const top = parts[0];
  const head = headline === false ? null : (headline ?? (top === undefined ? null : { value: format(top.amount, top.amount / whole), caption: top.label }));
  return (
    <figure className={['v-share', className].filter(Boolean).join(' ')}>
      {top === undefined ? <p className="v-share-empty">{empty}</p> : (
        <>
          {head === null ? null : (
            <p className="v-share-head">
              <span className="v-share-value">{head.value}</span>
              {head.caption === undefined ? null : <span className="v-share-caption">{head.caption}</span>}
            </p>
          )}
          <div className="v-share-bar" aria-hidden="true">
            {rows.map((row) => <span key={row.label} data-shade={row.shade} style={{ width: `${(row.amount / whole) * 100}%` }} />)}
          </div>
          <ul className="v-share-key" aria-label={label}>
            {rows.map((row) => (
              <li key={row.label}>
                <span className="v-share-dot" data-shade={row.shade} aria-hidden="true" />
                <span className="v-share-name">{row.label}</span>
                <span className="v-share-amount">{format(row.amount, row.amount / whole)}</span>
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
