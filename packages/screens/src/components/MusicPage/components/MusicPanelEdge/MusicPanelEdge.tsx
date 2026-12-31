import { ChevronLeft as ChevronLeftIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import type { MusicPanelEdgeProps } from "@ValenceScreens/components/MusicPage/components/MusicPanelEdge/MusicPanelEdge.types";

/**
 * The far edge of the music section while the side panel is closed: nothing to see until the
 * pointer comes near it or the keyboard reaches it, when the whole height of the edge frosts over
 * and an arrow slides in that opens the panel again on whichever part was last open.
 *
 * @param label - What the edge says it opens.
 * @param onOpen - Opens the panel.
 */
const MusicPanelEdge = ({ label, onOpen }: MusicPanelEdgeProps) => (
  <Button
    variant="plain"
    morph={false}
    tooltip={false}
    aria-label={label}
    className="group absolute inset-y-0 end-0 z-20 hidden h-auto w-6 items-center justify-center rounded-none p-0 lg:flex"
    onClick={onOpen}
  >
    <span
      aria-hidden
      className="absolute inset-0 bg-[color-mix(in_oklab,var(--frame-panel)_45%,transparent)] opacity-0 backdrop-blur-xl transition-opacity duration-300 ease-out group-hover:opacity-100 group-focus-visible:opacity-100"
    />
    <span className="relative flex translate-x-1 text-text opacity-0 transition duration-300 ease-out group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 rtl:-translate-x-1 rtl:rotate-180">
      <Icon of={ChevronLeftIcon} size={18} />
    </span>
  </Button>
);

MusicPanelEdge.displayName = "MusicPanelEdge";

export { MusicPanelEdge };
