import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Clock as ClockIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import { Separator } from "@ValenceLabs/core/components/Separator/Separator";
import { saveGuideOffset } from "@ValenceClient/live/saveGuideOffset";
import { LIVE_GUIDE_OFFSET_SCOPES } from "@ValenceContracts/schemas/LiveGuideOffset";
import type { LiveGuideOffsetScope } from "@ValenceContracts/schemas/LiveGuideOffset";
import type { GuideOffsetMenuProps } from "@ValenceScreens/components/LiveTvPage/components/LivePlayer/components/GuideOffsetMenu/GuideOffsetMenu.types";
import { t } from "@ValenceI18n/t";

const STEPS = [-60, -30, 30, 60] as const;

/**
 * Words for a number of minutes a guide is moved by, such as "+1 h 30 min" or "−30 min".
 *
 * @param minutes - The minutes, fewer than none for earlier.
 * @returns The words.
 */
const describeShift = (minutes: number): string => {
  const hours = Math.trunc(Math.abs(minutes) / 60);
  const rest = Math.abs(minutes) % 60;
  const sign = minutes < 0 ? "−" : "+";

  return hours === 0
    ? t("screens.liveTvPage.guideShiftMinutes", { sign, minutes: rest })
    : rest === 0
      ? t("screens.liveTvPage.guideShiftHours", { sign, hours })
      : t("screens.liveTvPage.guideShiftHoursMinutes", { sign, hours, minutes: rest });
};

/**
 * For an administrator, where a channel's guide can be moved earlier or later until what it says
 * is on lines up with what is: a step at a time, for the channel alone, every channel of its source
 * or every channel reading its guide, or the correction taken away. The guide is read again at once
 * so the change can be seen.
 *
 * @param channel - The channel being watched.
 */
const GuideOffsetMenu = ({ channel }: GuideOffsetMenuProps) => {
  const cache = useQueryClient();
  const [scope, setScope] = useState<LiveGuideOffsetScope>("channel");
  const now = channel.guideOffsetMinutes ?? 0;
  const scopeNames: Record<LiveGuideOffsetScope, string> = {
    channel: t("screens.liveTvPage.thisChannelOnly"),
    source: t("screens.liveTvPage.everyChannelFromThisSource"),
    guide: t("screens.liveTvPage.everyChannelOnThisGuide"),
  };

  const move = (minutes: number) => {
    void saveGuideOffset(channel.id, scope, minutes).then(() =>
      cache.invalidateQueries({ queryKey: ["live", "guide"] }),
    );
  };

  return (
    <Button
      variant="ghost"
      size="lg"
      shape="pill"
      icon={ClockIcon}
      label={t("screens.liveTvPage.guideIsWrong")}
    >
      <ButtonMenu>
        <DropdownGroup
          label={
            now === 0
              ? t("screens.liveTvPage.moveTheGuide")
              : t("screens.liveTvPage.guideMovedBy", { shift: describeShift(now) })
          }
        >
          {STEPS.map((step) => (
            <DropdownItem
              key={step}
              onClick={() => {
                move(now + step);
              }}
            >
              {describeShift(step)}
            </DropdownItem>
          ))}
          {now === 0 ? null : (
            <DropdownItem
              onClick={() => {
                move(0);
              }}
            >
              {t("screens.jobRunner.describeJobGroup.reset")}
            </DropdownItem>
          )}
        </DropdownGroup>
        <Separator inset="menu" />
        <DropdownGroup label={t("screens.liveTvPage.correct")}>
          <DropdownRadioGroup
            value={scope}
            onValueChange={(next: string) => {
              setScope(LIVE_GUIDE_OFFSET_SCOPES.find((one) => one === next) ?? "channel");
            }}
          >
            {LIVE_GUIDE_OFFSET_SCOPES.map((one) => (
              <DropdownRadioItem key={one} value={one}>
                {scopeNames[one]}
              </DropdownRadioItem>
            ))}
          </DropdownRadioGroup>
        </DropdownGroup>
      </ButtonMenu>
    </Button>
  );
};

GuideOffsetMenu.displayName = "GuideOffsetMenu";

export { GuideOffsetMenu };
