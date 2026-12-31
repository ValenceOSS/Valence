import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { ArtworkTileProps } from "@ValenceScreens/components/AdminArea/components/ArtworkPicker/components/ArtworkTile/ArtworkTile.types";
import { t } from "@ValenceI18n/t";

const SHAPES = {
  poster: "aspect-[2/3]",
  backdrop: "aspect-video",
  logo: "aspect-video",
} as const;

/**
 * One picture an administrator can choose for a title, drawn in the shape it will be shown in and
 * ringed while it is the one chosen. A logo is set on a darkened panel and fitted whole, since its
 * lettering is usually light and has no background of its own. With no picture it stands for going
 * back to the catalogue's own pick.
 *
 * @param kind - Which kind of picture, which decides its shape.
 * @param label - What pressing it chooses, for somebody who cannot see it.
 * @param previewUrl - A small copy of the picture, or null for the catalogue's own pick.
 * @param note - A few words shown on it, such as the language its lettering is in.
 * @param isChosen - Whether it is the picture in use.
 * @param isBusy - Whether choosing it is under way.
 * @param onChoose - Told it was chosen.
 */
const ArtworkTile = ({
  kind,
  label,
  previewUrl,
  note,
  isChosen,
  isBusy,
  onChoose,
}: ArtworkTileProps) => (
  <Button
    variant="plain"
    size="xs"
    aria-label={label}
    tooltip={false}
    pressed={isChosen || undefined}
    morph={false}
    onClick={onChoose}
    className={cn(
      "group relative block h-auto w-full overflow-hidden rounded-lg p-0 ring-1 ring-line [&>.v-btn-text]:contents",
      "transition-shadow duration-[var(--duration-fast)] ease-[var(--ease-out)] motion-reduce:transition-none",
      isChosen ? "ring-[3px] ring-accent" : "pointer-fine:hover:ring-border",
      SHAPES[kind],
      kind === "logo" || previewUrl === null ? "bg-raised" : "bg-surface",
    )}
  >
    {previewUrl === null ? (
      <span className="flex h-full w-full items-center justify-center px-3 text-center text-sm font-medium text-text">
        {t("screens.artworkPicker.artworkTile.theCataloguesPick")}
      </span>
    ) : (
      <img
        src={previewUrl}
        alt=""
        loading="lazy"
        draggable={false}
        className={cn(
          "absolute inset-0 size-full",
          kind === "logo" ? "object-contain p-4" : "object-cover",
        )}
      />
    )}

    <span className="absolute bottom-2 start-2">
      <Badge tone="contrast" size="sm">
        {isChosen ? t("screens.artworkPicker.artworkTile.chosen") : note}
      </Badge>
    </span>

    {isBusy ? (
      <span className="absolute inset-0 flex items-center justify-center bg-scrim">
        <Spinner size="md" label={t("screens.artworkPicker.artworkTile.choosingThisPicture")} />
      </span>
    ) : null}
  </Button>
);

ArtworkTile.displayName = "ArtworkTile";

export { ArtworkTile };
