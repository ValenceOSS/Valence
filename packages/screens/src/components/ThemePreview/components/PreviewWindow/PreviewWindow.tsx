import { cn } from "@ValenceLabs/core/functions/cn";
import type { PreviewWindowProps } from "@ValenceScreens/components/ThemePreview/components/PreviewWindow/PreviewWindow.types";

const SHADES = {
  light: {
    surface: "bg-[var(--preview-light-surface)]",
    line: "border-[var(--preview-light-line)]",
    text: "bg-[var(--preview-light-text)]",
    muted: "bg-[var(--preview-light-muted)]",
    play: "bg-[var(--preview-light-play)]",
    track: "bg-[var(--preview-light-track)]",
    poster: "bg-[var(--preview-light-line)]",
    picked: "bg-[var(--preview-light-text)]",
  },
  dark: {
    surface: "bg-[var(--preview-dark-surface)]",
    line: "border-[var(--preview-dark-line)]",
    text: "bg-[var(--preview-dark-text)]",
    muted: "bg-[var(--preview-dark-muted)]",
    play: "bg-[var(--preview-dark-play)]",
    track: "bg-[var(--preview-dark-track)]",
    poster: "bg-[var(--preview-dark-line)]",
    picked: "bg-[var(--preview-dark-text)]",
  },
} as const;

const TABS = ["w-[11%]", "w-[10%]", "w-[11%]", "w-[10%]", "w-[10%]", "w-[12%]"] as const;

const TOOLS = ["tool-1", "tool-2", "tool-3", "tool-4"] as const;

const POSTERS = [
  "poster-1",
  "poster-2",
  "poster-3",
  "poster-4",
  "poster-5",
  "poster-6",
  "poster-7",
  "poster-8",
  "poster-9",
] as const;

/**
 * The home page of Valence drawn small in one shade, whatever shade the page around it is in: the
 * bar along the top with its pill of places, tools and face, the hero with its title and Play, and a row of
 * posters beneath.
 *
 * @param shade - Light or dark.
 * @param className - Extra classes for the caller's own layout.
 */
const PreviewWindow = ({ shade, className }: PreviewWindowProps) => {
  const colours = SHADES[shade];

  return (
    <span className={cn("flex flex-col gap-[5%] p-[4%]", colours.surface, className)}>
      <span className="flex h-[6.5%] items-center justify-between">
        <span className="flex h-full w-[20%] items-center gap-[4%]">
          <span className={cn("aspect-square h-[50%] rounded-[1px]", colours.text)} />
          <span className={cn("h-[42%] w-[48%] rounded-[1px]", colours.text)} />
          <span className={cn("h-[10%] w-[8%] rounded-full opacity-60", colours.muted)} />
          <span className={cn("h-[10%] w-[8%] rounded-full opacity-60", colours.muted)} />
        </span>

        <span
          className={cn(
            "flex h-full w-[42%] items-center rounded-full p-[0.6%] ring-[0.5px] ring-inset",
            colours.track,
            shade === "light"
              ? "ring-[var(--preview-light-line)]"
              : "ring-[var(--preview-dark-line)]",
          )}
        >
          <span className={cn("h-full w-[15%] shrink-0 rounded-full", colours.picked)} />

          <span className="flex flex-1 items-center justify-evenly">
            {TABS.map((width, at) => (
              <span
                key={at}
                className={cn("h-[1.5px] rounded-full opacity-80", width, colours.text)}
              />
            ))}
          </span>
        </span>

        <span className="flex h-full w-[20%] items-center justify-end gap-[5%]">
          {TOOLS.map((tool) => (
            <span
              key={tool}
              className={cn("size-[3px] shrink-0 rounded-full opacity-80", colours.text)}
            />
          ))}

          <span
            className={cn(
              "flex h-full w-[34%] items-center gap-[10%] rounded-full p-[1.5%]",
              colours.track,
            )}
          >
            <span className="aspect-square h-full shrink-0 rounded-full bg-[var(--preview-face)]" />
            <span className={cn("h-[1.5px] w-[35%] rounded-full", colours.text)} />
          </span>
        </span>
      </span>

      <span className="flex flex-1 flex-col justify-end gap-[5%] rounded-[4px] bg-[image:var(--preview-hero)] p-[5%]">
        <span className="h-[18%] w-[45%] rounded-[2px] bg-[var(--preview-on-hero)]" />
        <span className="h-[5%] w-[55%] rounded-full bg-[var(--preview-on-hero)] opacity-50" />
        <span className="h-[5%] w-[40%] rounded-full bg-[var(--preview-on-hero)] opacity-50" />

        <span className="mt-[2%] flex h-[13%] gap-[2%]">
          <span className={cn("h-full w-[25%] rounded-[2px]", colours.play)} />
          <span className="h-full w-[12%] rounded-[2px] bg-[var(--preview-on-hero)] opacity-25" />
        </span>
      </span>

      <span className="flex h-[26%] gap-[2%] overflow-hidden">
        {POSTERS.map((poster) => (
          <span
            key={poster}
            className={cn("aspect-[2/3] h-full shrink-0 rounded-[2px]", colours.poster)}
          />
        ))}
      </span>
    </span>
  );
};

PreviewWindow.displayName = "PreviewWindow";

export { PreviewWindow };
