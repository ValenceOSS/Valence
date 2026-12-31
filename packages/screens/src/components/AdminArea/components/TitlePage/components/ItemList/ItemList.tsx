import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { Tooltip } from "@ValenceLabs/core/components/Tooltip/Tooltip";
import { describeNarration } from "@ValenceClient/requests/describeNarration";
import { partOfItem } from "@ValenceClient/requests/partOfItem";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { TITLE_PART_LOOKS } from "@ValenceScreens/requests/TITLE_PART_LOOKS";
import { QUALITY_NAMES } from "@ValenceScreens/components/AdminArea/QUALITY_NAMES";
import type { ItemListProps } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/ItemList/ItemList.types";
import { t } from "@ValenceI18n/t";

/**
 * What a request waits for, one row each, where there is more than one and no seasons to group it
 * by — an artist's albums: its title and when it came out, how many of its tracks came where fewer
 * did than its longest edition has, the quality the library holds it at where a lossless copy is
 * looked for, an audiobook's narration, where it stands, with why on hover where something went wrong, and a switch to follow
 * it.
 *
 * @param title - What the list is.
 * @param request - The request.
 * @param items - What it waits for.
 * @param isFollowing - Whether follow switches can be pressed right now.
 * @param onFollow - Told something to follow or stop following.
 */
const ItemList = ({ title, request, items, isFollowing, onFollow }: ItemListProps) => {
  const narrationOf = (item: ItemListProps["items"][number]) =>
    item.narration === null || item.narration === undefined
      ? undefined
      : (request.narrations ?? []).find((narration) => narration.asin === item.narration);

  return (
    <Card title={title} padding="none">
      <ul className="flex flex-col divide-y divide-line">
        {items.map((item) => {
          const look = TITLE_PART_LOOKS[partOfItem(item, request.approval)];
          const problem = item.problem?.message ?? null;

          return (
            <li key={item.id} className="flex flex-wrap items-center gap-4 py-3 ps-5 pe-3">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium text-text">{item.title}</span>
                {item.airDate === null ? null : (
                  <span className="text-xs text-muted">{item.airDate.slice(0, 4)}</span>
                )}
                {(item.trackCount ?? null) === null ||
                (item.filedTrackCount ?? null) === null ||
                (item.filedTrackCount ?? 0) >= (item.trackCount ?? 0) ? null : (
                  <span className="text-xs text-muted">
                    {t("screens.adminArea.titlePage.itemList.filedOfTotalTracks", {
                      filed: (item.filedTrackCount ?? 0).toString(),
                      total: (item.trackCount ?? 0).toString(),
                    })}
                  </span>
                )}
                {item.heldQuality === null || item.heldQuality === undefined ? null : (
                  <span className="text-xs text-muted">
                    {t("screens.adminArea.titlePage.itemList.youHaveItAsQuality", {
                      quality: QUALITY_NAMES[item.heldQuality],
                    })}
                  </span>
                )}
                {item.format === null || item.format === undefined ? null : (
                  <span className="text-xs text-muted">
                    {item.format === "audiobook" ? t("common.audiobook") : t("common.ebook")}
                  </span>
                )}
                {narrationOf(item) === undefined ? null : (
                  <span className="text-xs text-muted">
                    {describeNarration(
                      narrationOf(item) ?? { narrators: [], runtimeMinutes: null },
                    )}
                  </span>
                )}
              </span>

              <Tooltip label={problem ?? ""} disabled={problem === null}>
                <span
                  tabIndex={problem === null ? undefined : 0}
                  className="w-32 shrink-0 rounded-full outline-none focus-visible:focus-ring"
                >
                  <Badge size="sm" tone={look.tone}>
                    {look.label}
                  </Badge>
                </span>
              </Tooltip>

              <Switch
                label={t("screens.adminArea.titlePage.seasonList.followName", {
                  name: item.title,
                })}
                hideLabel
                checked={item.isFollowed}
                disabled={isFollowing}
                onCheckedChange={() => {
                  onFollow(item, !item.isFollowed);
                }}
              />
            </li>
          );
        })}
      </ul>
    </Card>
  );
};

ItemList.displayName = "ItemList";

export { ItemList };
