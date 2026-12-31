import { useState } from "react";
import { ChevronDown as ChevronDownIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Checkbox } from "@ValenceLabs/core/components/Checkbox/Checkbox";
import { cn } from "@ValenceLabs/core/functions/cn";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { SettingInfo } from "@ValenceScreens/components/SettingInfo/SettingInfo";
import { groupCategories } from "@ValenceScreens/components/AdminArea/components/IndexerDialog/components/CategoryPicker/groupCategories";
import type { CategoryPickerProps } from "@ValenceScreens/components/AdminArea/components/IndexerDialog/components/CategoryPicker/CategoryPicker.types";
import { t } from "@ValenceI18n/t";

const TURNS = "transition-transform duration-[var(--duration-fast)] motion-reduce:transition-none";

/**
 * Which of an indexer's categories it searches, as one row of its settings saying how many are
 * chosen — all of them, where none are — that opens onto the categories grouped by what they are
 * part of. A group is ticked whole, or opened to tick its own categories, and says how many of them
 * are chosen, so a site with sixty categories reads as a dozen lines.
 *
 * @param categories - The indexer's categories.
 * @param chosen - The ids of those chosen.
 * @param onChange - Told the ids chosen once they change.
 */
const CategoryPicker = ({ categories, chosen, onChange }: CategoryPickerProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const groups = groupCategories(categories);
  const isChosen = new Set(chosen);

  const choose = (ids: readonly number[], isOn: boolean) => {
    onChange(isOn ? [...new Set([...chosen, ...ids])] : chosen.filter((id) => !ids.includes(id)));
  };

  return (
    <div className="flex flex-col">
      <ListRow
        title={t("common.categories")}
        info={
          <SettingInfo
            name={t("common.categories")}
            detail={t("screens.adminArea.indexerDialog.onlySearchTheseChooseNoneTo")}
          />
        }
      >
        <Button
          variant="secondary"
          size="sm"
          aria-expanded={isOpen}
          onClick={() => {
            setIsOpen(!isOpen);
          }}
        >
          {chosen.length === 0
            ? t("common.all")
            : t("common.count.selected", { count: chosen.length })}
          <Icon of={ChevronDownIcon} size={14} className={cn(TURNS, isOpen ? "rotate-180" : "")} />
        </Button>
      </ListRow>

      {isOpen ? (
        <ul className="valence-well my-3 flex flex-col divide-y divide-[var(--surface-line)] rounded-xl">
          {groups.map((group) => {
            const ids = group.categories.map(({ category }) => category.id);
            const count = ids.filter((id) => isChosen.has(id)).length;
            const isWhole = count === ids.length;
            const isGroupOpen = opened.has(group.name);
            const hasMembers = ids.length > 1;

            return (
              <li key={group.name} className="flex flex-col">
                <div className="flex items-center gap-3 px-3 py-2">
                  <Checkbox
                    label={group.name}
                    checked={isWhole}
                    indeterminate={count > 0 && !isWhole}
                    onCheckedChange={() => {
                      choose(ids, !isWhole);
                    }}
                    className="min-w-0 flex-1"
                  />

                  {hasMembers ? (
                    <>
                      <span className="text-xs text-muted tabular-nums">
                        {t("common.doneOfTotal", {
                          done: count.toString(),
                          total: ids.length.toString(),
                        })}
                      </span>
                      <Button
                        variant="subtle"
                        size="xs"
                        tooltip={false}
                        aria-expanded={isGroupOpen}
                        aria-label={
                          isGroupOpen
                            ? t("screens.adminArea.mediaRequestsPanel.hideWhatTitleIsMadeOf", {
                                title: group.name,
                              })
                            : t("screens.adminArea.mediaRequestsPanel.showWhatTitleIsMadeOf", {
                                title: group.name,
                              })
                        }
                        className="flex size-6 shrink-0 items-center justify-center"
                        onClick={() => {
                          const next = new Set(opened);

                          if (isGroupOpen) {
                            next.delete(group.name);
                          } else {
                            next.add(group.name);
                          }

                          setOpened(next);
                        }}
                      >
                        <Icon
                          of={ChevronDownIcon}
                          size={16}
                          className={cn(TURNS, isGroupOpen ? "" : "-rotate-90")}
                        />
                      </Button>
                    </>
                  ) : null}
                </div>

                {isGroupOpen && hasMembers ? (
                  <div className="grid gap-x-4 gap-y-2 ps-10 pe-3 pb-3 sm:grid-cols-2">
                    {group.categories.map(({ category, shown }) => (
                      <Checkbox
                        key={category.id}
                        label={shown}
                        checked={isChosen.has(category.id)}
                        onCheckedChange={(isOn) => {
                          choose([category.id], isOn);
                        }}
                      />
                    ))}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
};

CategoryPicker.displayName = "CategoryPicker";

export { CategoryPicker };
