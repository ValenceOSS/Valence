import { cn } from "@ValenceLabs/core/functions/cn";
import { useState, type ReactNode } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import type { Glyph } from "@ValenceLabs/core/components/Glyph/Glyph";
import type { ShareBarProps } from "@ValenceLabs/core/components/ShareBar/ShareBar.types";

const PERCENT = new Intl.NumberFormat(undefined, {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Writes a share as a percentage to one place, with anything above nothing but too small to show written as under a tenth of a percent. */
const percent = (share: number) => (share > 0 && share < 0.0005 ? "<0.1%" : PERCENT.format(share));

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
  restLabel = "Free",
  restIcon,
  restAbout,
  format = (_, share) => percent(share),
  headline,
  about = (share) => `${percent(share)} of the whole.`,
  action,
  columns = 1,
  empty = "Nothing to show yet.",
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
            id: "__rest",
            label: restLabel,
            amount: rest,
            shade: -1,
            colour: "var(--share-rest)",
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
        className="size-2 shrink-0 rounded-[50%]"
        data-shade={row.colour === undefined ? row.shade : undefined}
        style={row.colour === undefined ? undefined : { background: row.colour }}
        aria-hidden="true"
      />
    ) : (
      <row.icon className="size-4 shrink-0" style={{ color: row.colour }} aria-hidden="true" />
    );
  return (
    <figure
      className={cn(
        'v-share @container m-0 flex min-w-0 flex-col gap-5 [--share-ground:var(--color-raised)] [--share-rest:color-mix(in_oklab,var(--color-text)_16%,transparent)] [&_[data-shade]]:[--part:var(--share-rest)] [&_[data-shade]]:bg-(--part) [&&_[data-shade="0"]]:[--part:var(--color-accent)] [&&_[data-shade="1"]]:[--part:color-mix(in_oklab,var(--color-accent)_70%,var(--share-ground))] [&&_[data-shade="2"]]:[--part:color-mix(in_oklab,var(--color-accent)_45%,var(--share-ground))] [&&_[data-shade="3"]]:[--part:color-mix(in_oklab,var(--color-accent)_25%,var(--share-ground))]',
        className,
      )}
      data-lit={telling || undefined}
    >
      {top === undefined ? (
        <p className="m-0 text-[14px] text-muted">{empty}</p>
      ) : (
        <>
          {head === null && action === undefined ? null : (
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-col gap-2">
                {head === null ? null : (
                  <p className="m-0 flex flex-wrap items-baseline [gap:4px_8px]">
                    <span className="font-sans text-[30px] font-semibold [line-height:1.1] tracking-[-0.03em] text-text tabular-nums [unicode-bidi:plaintext]">
                      {head.value}
                    </span>
                    {head.caption === undefined ? null : (
                      <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-[14px] text-muted">
                        {head.caption}
                      </span>
                    )}
                  </p>
                )}
                {!telling || shown === undefined ? null : (
                  <p
                    className="m-0 flex h-6 min-w-0 items-center gap-2 overflow-hidden text-[14px]"
                    aria-live="polite"
                  >
                    {mark(shown)}
                    <span className="shrink-0 font-medium text-text">{shown.label}</span>
                    <span className="shrink-0 text-muted tabular-nums [unicode-bidi:plaintext]">
                      {format(shown.amount, shown.amount / whole)}
                    </span>
                    <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-muted">
                      {shown.about ?? about(shown.amount / whole)}
                    </span>
                  </p>
                )}
              </div>
              {action}
            </div>
          )}
          <div
            className="flex h-2.5 gap-0.5 overflow-hidden rounded-[999px] [&>span]:h-full [&>span]:min-w-0.5 [&>span]:flex-none [&>span]:bg-(--part) [&>span]:[transition:opacity_0.2s_var(--ease-out)] motion-reduce:[&>span]:[transition:none] [.v-share[data-lit]_&>span:not([data-lit])]:opacity-35"
            aria-hidden="true"
            onPointerLeave={point(null)}
          >
            {rows.map((row) => (
              <span
                key={row.id}
                data-shade={row.colour === undefined ? row.shade : undefined}
                data-lit={telling ? row.id === lit || undefined : undefined}
                style={{
                  width: `${(row.amount / whole) * 100}%`,
                  ...(row.colour === undefined ? {} : { "--part": row.colour }),
                }}
                onPointerEnter={telling ? point(row.id) : undefined}
              />
            ))}
          </div>
          <ul
            className="m-0 grid list-none grid-cols-[minmax(0,1fr)] [gap:8px_24px] p-0 data-[columns='2']:grid-cols-[repeat(2,minmax(0,1fr))] @max-[28rem]:data-[columns='2']:grid-cols-[minmax(0,1fr)] [.v-share[data-lit]_&]:[gap:2px_12px] [&>li]:flex [&>li]:min-w-0 [&>li]:items-center [&>li]:gap-2.5 [&>li]:text-[14px] [&_.v-share-row.v-btn]:flex [&_.v-share-row.v-btn]:w-full [&_.v-share-row.v-btn]:items-center [&_.v-share-row.v-btn]:justify-start [&_.v-share-row.v-btn]:rounded-[10px] [&_.v-share-row.v-btn]:[padding:8px_10px] [&_.v-share-row.v-btn]:text-start [&_.v-share-row.v-btn]:[transition:background-color_0.15s_var(--ease-out)] motion-reduce:[&_.v-share-row.v-btn]:[transition:none] [&_.v-share-row.v-btn[data-lit]]:bg-wash [&_.v-share-row.v-btn:focus-visible]:[outline:2px_solid_var(--color-ring)] [&_.v-share-row.v-btn:focus-visible]:-outline-offset-2 [&_.v-share-row>.v-btn-text]:flex [&_.v-share-row>.v-btn-text]:min-w-0 [&_.v-share-row>.v-btn-text]:flex-1 [&_.v-share-row>.v-btn-text]:items-center [&_.v-share-row>.v-btn-text]:gap-2.5"
            data-columns={columns}
            aria-label={label}
          >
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
                    <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-text">
                      {row.label}
                    </span>
                    <span className="shrink-0 text-muted tabular-nums [unicode-bidi:plaintext]">
                      {format(row.amount, row.amount / whole)}
                    </span>
                  </Button>
                ) : (
                  <>
                    {mark(row)}
                    <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-text">
                      {row.label}
                    </span>
                    <span className="shrink-0 text-muted tabular-nums [unicode-bidi:plaintext]">
                      {format(row.amount, row.amount / whole)}
                    </span>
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
ShareBar.displayName = "ShareBar";

export { ShareBar };
