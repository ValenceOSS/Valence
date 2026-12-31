import { Filter as FilterIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import { Separator } from "@ValenceLabs/core/components/Separator/Separator";
import { t } from "@ValenceI18n/t";
import type { CalendarFiltersProps } from "@ValenceScreens/components/CalendarPage/components/CalendarFilters/CalendarFilters.types";

/**
 * The button that narrows the release calendar: to films or shows, to what is in the library or
 * what was asked for, and, for somebody who may see them, to their own requests or everyone's. It
 * shows pressed while anything is narrowed.
 *
 * @param choice - What it is narrowed to.
 * @param maySeeEveryone - Whether everyone's requests may be shown.
 * @param onChoose - Told what it is narrowed to next.
 */
const CalendarFilters = ({ choice, maySeeEveryone, onChoose }: CalendarFiltersProps) => (
  <Button
    variant="ghost"
    size="xs"
    shape="pill"
    icon={FilterIcon}
    label={t("screens.calendarPage.narrowTheCalendar")}
    pressed={choice.kinds !== "all" || choice.from !== "all" || choice.who !== "mine"}
  >
    <ButtonMenu maxHeight={420}>
      <DropdownGroup label={t("common.kind")}>
        <DropdownRadioGroup
          value={choice.kinds}
          onValueChange={(next: string) => {
            onChoose({
              ...choice,
              kinds: next === "films" ? "films" : next === "shows" ? "shows" : "all",
            });
          }}
        >
          <DropdownRadioItem value="all">{t("common.all")}</DropdownRadioItem>
          <DropdownRadioItem value="films">{t("common.films")}</DropdownRadioItem>
          <DropdownRadioItem value="shows">{t("common.shows")}</DropdownRadioItem>
        </DropdownRadioGroup>
      </DropdownGroup>
      <Separator inset="menu" />
      <DropdownGroup label={t("screens.calendar.describeCalendarFilters.libraryOrRequests")}>
        <DropdownRadioGroup
          value={choice.from}
          onValueChange={(next: string) => {
            onChoose({
              ...choice,
              from: next === "library" ? "library" : next === "requests" ? "requests" : "all",
            });
          }}
        >
          <DropdownRadioItem value="all">{t("common.all")}</DropdownRadioItem>
          <DropdownRadioItem value="library">{t("common.inTheLibrary")}</DropdownRadioItem>
          <DropdownRadioItem value="requests">{t("common.requested")}</DropdownRadioItem>
        </DropdownRadioGroup>
      </DropdownGroup>
      {maySeeEveryone ? (
        <>
          <Separator inset="menu" />
          <DropdownGroup label={t("screens.calendar.describeCalendarFilters.whoseRequests")}>
            <DropdownRadioGroup
              value={choice.who}
              onValueChange={(next: string) => {
                onChoose({ ...choice, who: next === "everyone" ? "everyone" : "mine" });
              }}
            >
              <DropdownRadioItem value="mine">{t("screens.calendarPage.yours")}</DropdownRadioItem>
              <DropdownRadioItem value="everyone">{t("common.everyone")}</DropdownRadioItem>
            </DropdownRadioGroup>
          </DropdownGroup>
        </>
      ) : null}
    </ButtonMenu>
  </Button>
);

CalendarFilters.displayName = "CalendarFilters";

export { CalendarFilters };
