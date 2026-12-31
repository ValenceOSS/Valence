import { Checkbox } from "@ValenceLabs/core/components/Checkbox/Checkbox";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { MediaTile } from "@ValenceLabs/core/components/MediaTile/MediaTile";
import { VirtualGrid } from "@ValenceLabs/core/components/VirtualGrid/VirtualGrid";
import { useMatchesMedia } from "@ValenceLabs/core/functions/useMatchesMedia";
import { catalogueArtUrl } from "@ValenceClient/requests/catalogueArtUrl";
import { TITLE_STATUS_TONES } from "@ValenceScreens/requests/TITLE_STATUS_TONES";
import { meterOf } from "@ValenceScreens/components/AdminArea/components/CataloguePanel/components/CatalogueGrid/meterOf";
import type { MediaGridSize } from "@ValenceScreens/components/MediaGrid/MediaGrid.types";
import type { CatalogueGridProps } from "@ValenceScreens/components/AdminArea/components/CataloguePanel/components/CatalogueGrid/CatalogueGrid.types";
import { t } from "@ValenceI18n/t";

const CARD_WIDTHS: Readonly<Record<MediaGridSize, number>> = {
  small: 130,
  medium: 170,
  large: 220,
};

const PHONE_CARD_WIDTHS: Readonly<Record<MediaGridSize, number>> = {
  small: 90,
  medium: 130,
  large: 220,
};

const ROOM_OF_A_TABLET = "(min-width: 48rem)";

const POSTER_TO_WIDTH = 1.5;

const UNDER_A_CARD = 64;

/**
 * The Catalogue's titles as posters, at the size the library pages use, each wearing the mark of
 * where it stands in its colour, as the statuses above the grid wear it, saying in full on hover how
 * much of it is here, with a bar along its foot filling as it arrives. A title in the library with
 * only some of it here shows how much beside its mark. While choosing, a title waiting on
 * approval wears a box to tick. On a phone the cards are allowed narrower, so two fit across at the
 * middle size rather than one poster the width of the screen.
 *
 * @param entries - The titles shown.
 * @param size - How large the cards are.
 * @param isSquare - Whether the art is square, as album covers and artists are.
 * @param isChoosing - Whether titles are being chosen to approve or decline together.
 * @param chosen - The keys of the titles chosen.
 * @param onChoose - Told a title ticked or unticked.
 * @param onOpen - Told a title opened.
 */
const CatalogueGrid = ({
  entries,
  size,
  isSquare,
  isChoosing,
  chosen,
  onChoose,
  onOpen,
}: CatalogueGridProps) => {
  const least = (useMatchesMedia(ROOM_OF_A_TABLET) ? CARD_WIDTHS : PHONE_CARD_WIDTHS)[size];

  return (
    <VirtualGrid
      count={entries.length}
      label={t("screens.adminArea.cataloguePanel.titles")}
      leastCardWidth={least}
      rowHeight={least * (isSquare ? 1 : POSTER_TO_WIDTH) + UNDER_A_CARD}
    >
      {(at) => {
        const entry = entries[at];

        if (entry === undefined) {
          return null;
        }

        const imageUrl = catalogueArtUrl(entry);
        const meter = meterOf(entry);
        const isChoosable = isChoosing && entry.status === "toApprove" && entry.requestId !== null;

        return (
          <div className="relative">
            <MediaTile
              title={entry.title}
              subtitle={entry.subtitle ?? entry.year?.toString() ?? ""}
              picture={imageUrl}
              shape={isSquare ? "square" : "poster"}
              corner={
                <span role="img" aria-label={meter.label} className="flex">
                  <Badge
                    size="xs"
                    tone={TITLE_STATUS_TONES[entry.status].badge}
                    icon={TITLE_STATUS_TONES[entry.status].icon ?? null}
                  >
                    {entry.status === "library" && entry.held < entry.total
                      ? t("screens.adminArea.titlePage.seasonList.heldOfTotal", {
                          held: entry.held.toString(),
                          total: entry.total.toString(),
                        })
                      : undefined}
                  </Badge>
                </span>
              }
              {...(meter.value < 100 && (entry.held > 0 || entry.status === "missing")
                ? { meter }
                : {})}
              onPress={() => {
                if (isChoosable) {
                  onChoose(entry.key, !chosen.has(entry.key));
                } else {
                  onOpen(entry);
                }
              }}
            />

            {isChoosable ? (
              <span className="absolute start-2 top-2 rounded-md z-20 bg-raised p-1 shadow-raise">
                <Checkbox
                  label={t("common.selectTitle", { title: entry.title })}
                  hideLabel
                  checked={chosen.has(entry.key)}
                  onCheckedChange={(isChosen) => {
                    onChoose(entry.key, isChosen);
                  }}
                />
              </span>
            ) : null}
          </div>
        );
      }}
    </VirtualGrid>
  );
};

CatalogueGrid.displayName = "CatalogueGrid";

export { CatalogueGrid };
