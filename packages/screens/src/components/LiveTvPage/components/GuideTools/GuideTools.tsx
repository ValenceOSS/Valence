import {
  ListFilter as FilterIcon,
  Search as SearchIcon,
  X as CloseIcon,
} from "@keyline-icons/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Separator } from "@ValenceLabs/core/components/Separator/Separator";
import { LIVE_SHOWING } from "@ValenceClient/live/LIVE_SHOWING";
import { t } from "@ValenceI18n/t";
import type { GuideToolsProps } from "@ValenceScreens/components/LiveTvPage/components/GuideTools/GuideTools.types";

const { all: ALL, favourites: FAVOURITES, onAir: ON_AIR } = LIVE_SHOWING;

/**
 * The live TV guide's own tools, in its corner above the channels: a search that opens out of its
 * button over the ruler as a field, and folds back into it, finds channels loosely as it is typed and closes when cleared, and a filter
 * narrowing the guide to channels on air, favourites or one group. Each is marked while it narrows
 * the guide.
 *
 * @param search - What is being searched for.
 * @param onSearch - Told what to search for.
 * @param showing - Which channels are shown.
 * @param onShow - Told which channels to show.
 * @param groups - The groups the channels fall into.
 */
const GuideTools = ({ search, onSearch, showing, onShow, groups }: GuideToolsProps) => {
  const [isSearching, setIsSearching] = useState(search !== "");
  const field = useRef<HTMLInputElement>(null);
  const close = () => {
    onSearch("");
    setIsSearching(false);
  };

  useEffect(() => {
    if (isSearching) {
      field.current?.focus();
    }
  }, [isSearching]);

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="xs"
        shape="pill"
        icon={SearchIcon}
        label={t("screens.liveTvPage.findAChannel")}
        pressed={search !== ""}
        onClick={() => {
          setIsSearching(true);
        }}
      />
      <Button
        variant="ghost"
        size="xs"
        shape="pill"
        icon={FilterIcon}
        label={t("screens.liveTvPage.whichChannels")}
        pressed={showing !== ALL}
      >
        <ButtonMenu maxHeight={320}>
          <DropdownRadioGroup
            value={showing}
            onValueChange={(next: string) => {
              onShow(next);
            }}
          >
            <DropdownRadioItem value={ALL} closeOnClick>
              {t("screens.liveTvPage.allChannels")}
            </DropdownRadioItem>
            <DropdownRadioItem value={ON_AIR} closeOnClick>
              {t("screens.liveTvPage.onAirNow")}
            </DropdownRadioItem>
            <DropdownRadioItem value={FAVOURITES} closeOnClick>
              {t("common.favourites")}
            </DropdownRadioItem>
            {groups.length === 0 ? null : (
              <>
                <Separator inset="menu" />
                <DropdownGroup label={t("screens.liveTvPage.groups")}>
                  {groups.map((group) => (
                    <DropdownRadioItem key={group} value={group} closeOnClick>
                      {group}
                    </DropdownRadioItem>
                  ))}
                </DropdownGroup>
              </>
            )}
          </DropdownRadioGroup>
        </ButtonMenu>
      </Button>
      <span
        data-open={isSearching ? "" : undefined}
        aria-hidden={isSearching ? undefined : true}
        inert={!isSearching}
        className="pointer-events-none invisible absolute inset-y-0 start-0 z-50 flex w-[100cqw] items-center gap-2 bg-(--guide-bg) ps-3 pe-2 [clip-path:inset(0_calc(100%-4.5rem)_0_0)] opacity-0 [transition:clip-path_0.2s_cubic-bezier(0.23,1,0.32,1),opacity_0.12s_ease-out,visibility_0s_linear_0.2s] data-open:pointer-events-auto data-open:visible data-open:[clip-path:inset(0)] data-open:opacity-100 data-open:[transition:clip-path_0.28s_cubic-bezier(0.23,1,0.32,1),opacity_0.12s_ease-out,visibility_0s] motion-reduce:[clip-path:none] motion-reduce:[transition:opacity_0.12s_ease-out,visibility_0s_linear_0.12s]"
      >
        <Input
          ref={field}
          size="xs"
          shape="pill"
          icon={SearchIcon}
          className="w-72 max-w-full flex-none"
          aria-label={t("screens.liveTvPage.findAChannel")}
          placeholder={t("screens.liveTvPage.findAChannel")}
          value={search}
          onValueChange={onSearch}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              close();
            }
          }}
          onBlur={() => {
            if (search === "") {
              setIsSearching(false);
            }
          }}
          end={
            <Button
              variant="ghost"
              size="xs"
              shape="pill"
              icon={CloseIcon}
              label={t("common.close")}
              onClick={close}
            />
          }
        />
      </span>
    </div>
  );
};

GuideTools.displayName = "GuideTools";

export { GuideTools };
