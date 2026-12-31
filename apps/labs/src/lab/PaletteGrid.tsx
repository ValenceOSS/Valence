import { resolveHex } from "@ValenceLabsSite/lab/resolveHex";

const LIGHT = ["mist", "white", "fog", "stone", "ink", "blurple-ink"] as const;
const STATUS = ["mint", "lemon", "peach", "coral", "periwinkle", "mint"] as const;
const DARK = ["void", "carbon", "graphite", "ash", "cloud", "blurple"] as const;
const RAMP = [
  "blurple-50",
  "blurple-100",
  "blurple-200",
  "blurple-300",
  "blurple",
  "blurple-400",
  "blurple-500",
  "blurple-600",
  "blurple-700",
  "blurple-800",
] as const;

const Cell = ({ name, ring }: { name: string; ring?: boolean | undefined }) => (
  <div
    className="pg-cell"
    style={{ background: `var(--color-${name})` }}
    title={`${name} ${resolveHex(name)}`}
  >
    {ring ? (
      <span className="pg-ring" style={{ borderColor: `var(--color-${name}-mark)` }} />
    ) : null}
    <span className="pg-label">
      {name}
      <br />
      {resolveHex(name)}
    </span>
  </div>
);
Cell.displayName = "Cell";

const PaletteGrid = () => (
  <div
    className="pg"
    role="img"
    aria-label="The palette: light neutrals, status colours, dark neutrals and the blurple ramp"
  >
    {LIGHT.map((n) => (
      <Cell key={`l-${n}`} name={n} />
    ))}
    <div
      className="pg-ramp"
      style={{ background: `linear-gradient(${RAMP.map((n) => `var(--color-${n})`).join(", ")})` }}
    />
    {STATUS.map((n, i) => (
      <Cell key={`s-${n}-${i}`} name={n} ring />
    ))}
    {DARK.map((n) => (
      <Cell key={`d-${n}`} name={n} />
    ))}
  </div>
);
PaletteGrid.displayName = "PaletteGrid";

export { PaletteGrid };
