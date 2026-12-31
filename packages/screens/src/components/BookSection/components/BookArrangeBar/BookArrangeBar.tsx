import { useMemo } from "react";
import { ArrowDownWideNarrow as SortIcon } from "@keyline-icons/react";
import { AppliedFilters } from "@ValenceLabs/core/components/AppliedFilters/AppliedFilters";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import { FilterSplit } from "@ValenceLabs/core/components/FilterSplit/FilterSplit";
import { SegmentTrack } from "@ValenceLabs/core/components/SegmentTrack/SegmentTrack";
import { GridSizeChooser } from "@ValenceScreens/components/GridSizeChooser/GridSizeChooser";
import { bookFilterGroups } from "@ValenceScreens/components/BookLibrary/bookFilterGroups";
import { nameBookSort } from "@ValenceScreens/books/nameBookSort";
import { nameBookStatus } from "@ValenceScreens/books/nameBookStatus";
import { BOOK_SORTS } from "@ValenceScreens/books/BOOK_SORTS";
import { BOOK_STATUSES } from "@ValenceScreens/books/BOOK_STATUSES";
import { saveGridSize } from "@ValenceScreens/library/gridSizePreference";
import type { BookArrangeBarProps } from "@ValenceScreens/components/BookSection/components/BookArrangeBar/BookArrangeBar.types";
import { t } from "@ValenceI18n/t";

const EVERY_STATUS = "every";

/**
 * What narrows and orders a page of books, laid out the way the films page lays out its own: the
 * filters its books offer down the left, and on the right the order they come in, with whether to
 * show every book or only those at one stage, and how large the covers are drawn. The filters on
 * show sit beneath, each with a way to take it off.
 *
 * @param name - What the page is called.
 * @param books - Every book on the page, which decides what the filters offer.
 * @param keeps - Whether these are books to read or to hear, which decides what finished is called.
 * @param arrangement - How the books are arranged now.
 * @param onArrange - Told how somebody wants them arranged instead.
 */
const BookArrangeBar = ({ name, books, keeps, arrangement, onArrange }: BookArrangeBarProps) => {
  const groups = useMemo(() => bookFilterGroups(books), [books]);
  const lowered = name.toLowerCase();

  return (
    <>
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {groups.length === 0 ? null : (
            <FilterSplit
              label={t("screens.browseArea.filterTitle", { title: lowered })}
              countLabel={(count) => t("common.countFiltersOn", { count })}
              groups={groups}
              selected={arrangement.chosen}
              onChange={(chosen) => {
                onArrange({ ...arrangement, chosen });
              }}
            />
          )}

          <span className="flex-1" />

          <SegmentTrack label={t("screens.browseArea.orderTitle", { title: lowered })}>
            <Button variant="ghost" size="xs" icon={SortIcon} tooltip={false}>
              {nameBookSort(arrangement.sort)}
              <ButtonMenu align="end">
                <DropdownGroup label={t("common.order")}>
                  <DropdownRadioGroup
                    value={arrangement.sort}
                    onValueChange={(id: string) => {
                      const sort = BOOK_SORTS.find((one) => one === id);

                      if (sort !== undefined) {
                        onArrange({ ...arrangement, sort });
                      }
                    }}
                  >
                    {BOOK_SORTS.map((one) => (
                      <DropdownRadioItem key={one} value={one} closeOnClick>
                        {nameBookSort(one)}
                      </DropdownRadioItem>
                    ))}
                  </DropdownRadioGroup>
                </DropdownGroup>
                <DropdownGroup label={t("common.show")}>
                  <DropdownRadioGroup
                    value={arrangement.status ?? EVERY_STATUS}
                    onValueChange={(id: string) => {
                      onArrange({
                        ...arrangement,
                        status: BOOK_STATUSES.find((one) => one === id) ?? null,
                      });
                    }}
                  >
                    <DropdownRadioItem value={EVERY_STATUS} closeOnClick>
                      {t("screens.bookLibrary.everyStatus")}
                    </DropdownRadioItem>
                    {BOOK_STATUSES.map((one) => (
                      <DropdownRadioItem key={one} value={one} closeOnClick>
                        {nameBookStatus(one, keeps)}
                      </DropdownRadioItem>
                    ))}
                  </DropdownRadioGroup>
                </DropdownGroup>
              </ButtonMenu>
            </Button>
          </SegmentTrack>
        </div>

        <GridSizeChooser
          className="shrink-0"
          value={arrangement.size}
          onValueChange={(size) => {
            onArrange({ ...arrangement, size });
            saveGridSize(size);
          }}
        />
      </div>

      <AppliedFilters
        groups={groups}
        selected={arrangement.chosen}
        onRemove={(id) => {
          onArrange({
            ...arrangement,
            chosen: new Set([...arrangement.chosen].filter((one) => one !== id)),
          });
        }}
        onClear={() => {
          onArrange({ ...arrangement, chosen: new Set() });
        }}
        label={t("ui.appliedFilters.appliedFilters")}
        removeLabel={(said) => t("ui.appliedFilters.removeSaid", { said })}
        clearLabel={t("common.clearAll")}
      />
    </>
  );
};

BookArrangeBar.displayName = "BookArrangeBar";

export { BookArrangeBar };
