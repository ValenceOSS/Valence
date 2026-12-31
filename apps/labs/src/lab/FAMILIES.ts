import type { Family } from "@ValenceLabsSite/lab/palette.types";

const FAMILIES: readonly Family[] = [
  {
    title: "Light neutrals",
    note: "The page, cards, borders and text in light mode.",
    swatches: [
      { name: "white" },
      { name: "mist" },
      { name: "fog" },
      { name: "stone" },
      { name: "ink" },
    ],
  },
  {
    title: "Dark neutrals",
    note: "The same jobs in dark mode.",
    swatches: [
      { name: "void" },
      { name: "carbon" },
      { name: "graphite" },
      { name: "ash" },
      { name: "cloud" },
    ],
  },
  {
    title: "Blurple",
    note: "The brand blue. blurple-ink is the slightly deeper shade used for the accent in light mode.",
    swatches: [
      { name: "blurple" },
      { name: "blurple-ink" },
      ...["50", "100", "200", "300", "400", "500", "600", "700", "800"].map((s) => ({
        name: `blurple-${s}`,
      })),
    ],
  },
  ...(
    [
      ["mint", "Success"],
      ["lemon", "Warning"],
      ["peach", "Attention"],
      ["coral", "Error"],
      ["periwinkle", "Info"],
    ] as const
  ).map(([hue, role]) => ({
    title: hue[0]!.toUpperCase() + hue.slice(1),
    note: `${role}. The fill is for chips, bars and dots; mark for rings, icons and borders; ink for text in light mode; deep for text on the fill.`,
    swatches: [
      { name: hue, note: "fill" },
      { name: `${hue}-mark`, note: "mark" },
      { name: `${hue}-ink`, note: "ink" },
      { name: `${hue}-deep`, note: "deep" },
    ],
  })),
];

export { FAMILIES };
