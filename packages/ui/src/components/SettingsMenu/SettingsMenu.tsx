import { Icon } from "@ValenceUI/Icon";
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from "@keyline-icons/react";
import { Lock as LockFilledIcon } from "@keyline-icons/react/fill";
import { useEffect, useRef, useState } from "react";
import * as RadixPopover from "@radix-ui/react-popover";
import { Button } from "@ValenceUI/Button";
import { HoverHighlight } from "@ValenceUI/HoverHighlight";
import { MenuPages } from "@ValenceUI/MenuPages";
import { Switch } from "@ValenceUI/Switch";
import { useSlidingHighlight } from "@ValenceUI/useSlidingHighlight";
import { cn } from "@ValenceUI/cn";
import { MENU } from "@ValenceUI/tokens/menu";
import { POPUP_MOTION } from "@ValenceUI/animations/motion";
import { Tooltip } from "@ValenceUI/Tooltip";
import { usePortalContainer } from "@ValenceUI/usePortalContainer";
import type {
  SettingsChoiceRow,
  SettingsMenuProps,
  SettingsPanelRow,
  SettingsRow,
} from "@ValenceUI/SettingsMenu.types";

const ROW =
  "relative z-10 flex min-h-9 w-full items-center gap-3 rounded-[0.625rem] px-3 py-2 text-start text-sm";

/**
 * Reads what a row is currently set to, for the answer shown at its right — the chosen label for a
 * row of choices, the detail for a row that leads somewhere, and nothing at all for a toggle, whose
 * switch already says it.
 *
 * @param row - The row being read.
 * @returns The answer to show, or null where the row shows its own state.
 */
const answerOf = (row: SettingsRow): string | null => {
  if (row.kind === "choice") {
    return row.choices.find((choice) => choice.id === row.selectedId)?.label ?? null;
  }

  return row.kind === "toggle" ? null : (row.detail ?? null);
};

/**
 * Decides whether a row leads somewhere — to a list of choices or a panel — rather than doing
 * something where it stands, which is what decides whether it gets an arrow.
 *
 * @param row - The row being asked about.
 * @returns Whether pressing it opens something further.
 */
const opensSomething = (row: SettingsRow): row is SettingsChoiceRow | SettingsPanelRow =>
  row.kind === "choice" || row.kind === "panel";

/**
 * Everything about what is playing, behind one control: audio tracks, subtitles, quality, speed,
 * captions. Rows lead to their own panels rather than expanding in place, so the menu stays one
 * column wide over a picture rather than growing across it.
 *
 * @param label - What the menu is, read out to anybody who cannot see it.
 * @param trigger - The control that opens it.
 * @param triggerWhenOpen - What that control becomes while the menu is open.
 * @param rows - The settings, each a choice, a toggle or a panel.
 * @param onOpenChange - Told when the menu opens or closes.
 * @param isDisabled - Whether it can be opened at all.
 * @param tone - Whether it sits on the page or over film, where the page's colours say nothing.
 * @param offset - How far from its trigger it opens.
 * @param className - Extra classes for the caller's own layout.
 */
const SettingsMenu = ({
  label,
  trigger,
  triggerWhenOpen,
  rows,
  onOpenChange,
  isDisabled = false,
  tone = "default",
  offset = 12,
  className,
}: SettingsMenuProps) => {
  const portalContainer = usePortalContainer();

  const [openId, setOpenId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const { containerRef, rect, follow, clear } = useSlidingHighlight();
  const hasMoved = useRef(false);

  useEffect(() => {
    if (!hasMoved.current) {
      return;
    }

    hasMoved.current = false;
    containerRef.current
      ?.querySelector<HTMLElement>(
        '[data-menu-page]:not([inert]) :is(button, input, [role="switch"], [tabindex="0"]):not([disabled])',
      )
      ?.focus();
  }, [openId, containerRef]);

  const opened =
    rows.find(
      (row): row is SettingsChoiceRow | SettingsPanelRow =>
        opensSomething(row) && row.id === openId,
    ) ?? null;

  const close = () => {
    clear();
    setOpenId(null);
  };

  return (
    <RadixPopover.Root
      onOpenChange={(open) => {
        if (!open) {
          close();
        }

        setIsOpen(open);
        onOpenChange?.(open);
      }}
    >
      <Tooltip label={label}>
        <RadixPopover.Trigger
          aria-label={label}
          disabled={isDisabled}
          className={cn(
            "inline-flex size-10 shrink-0 items-center justify-center rounded-md outline-none",
            "text-current hover:bg-[var(--surface-hover)]",
            "transition-colors duration-[var(--duration-instant)] ease-[var(--ease-out)]",
            "motion-reduce:transition-none focus-visible:focus-ring",
            "data-[state=open]:bg-[var(--surface-active)] disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
        >
          {isOpen ? (triggerWhenOpen ?? trigger) : trigger}
        </RadixPopover.Trigger>
      </Tooltip>

      <RadixPopover.Portal
        {...(portalContainer === undefined ? {} : { container: portalContainer })}
      >
        <RadixPopover.Content
          aria-label={label}
          side="top"
          sideOffset={offset}
          align="end"
          collisionPadding={12}
          data-slot="settings-menu"
          className={cn(
            "z-50 flex w-80 flex-col overflow-hidden rounded-[calc((var(--radius-lg)+0.5rem)*min(var(--radius-scale),1))] p-2 text-text outline-none",
            tone === "overlay" ? "valence-glass valence-glass--film" : "valence-float",
            POPUP_MOTION,
          )}
        >
          <div
            ref={containerRef}
            onPointerMove={follow}
            onPointerLeave={clear}
            onFocusCapture={follow}
            onBlurCapture={clear}
            className="relative flex max-h-[66vh] flex-col overflow-y-auto overflow-x-hidden"
          >
            <HoverHighlight rect={rect} radius="nested" />

            <MenuPages page={opened?.id ?? "root"} direction={opened === null ? -1 : 1}>
              {opened === null
                ? rows.map((row) => {
                    const answer = answerOf(row);

                    if (row.kind === "toggle") {
                      return (
                        <Switch
                          key={row.id}
                          data-highlight={row.id}
                          label={row.label}
                          isOn={row.isOn}
                          onToggle={row.onToggle}
                          icon={row.icon}
                          tone={tone}
                          className={cn(ROW, "shrink-0 ")}
                        />
                      );
                    }

                    if (row.kind === "custom") {
                      return (
                        <div
                          key={row.id}
                          data-highlight={row.id}
                          className={cn(ROW, "shrink-0 cursor-default")}
                        >
                          <span className="shrink-0 text-text-muted">{row.icon}</span>

                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate">{row.label}</span>
                            {answer === null ? null : (
                              <span className="truncate text-xs text-text-muted">{answer}</span>
                            )}
                          </span>

                          {row.control}
                        </div>
                      );
                    }

                    return (
                      <Button
                        key={row.id}
                        data-highlight={row.id}
                        variant="bare"
                        size="none"
                        onClick={() => {
                          if (row.kind === "action") {
                            row.onSelect();

                            return;
                          }

                          clear();
                          hasMoved.current = true;
                          setOpenId(row.id);
                        }}
                        className={cn(ROW, "shrink-0 ")}
                      >
                        <span className="shrink-0 text-text-muted">{row.icon}</span>
                        <span className="shrink-0">{row.label}</span>

                        <span className="flex min-w-0 flex-1 items-center justify-end gap-1 text-text-muted">
                          <span className="truncate" title={answer ?? undefined}>
                            {answer}
                          </span>
                          <Icon of={ChevronRightIcon} size={16} className="shrink-0" />
                        </span>
                      </Button>
                    );
                  })
                : [
                    <Button
                      key="back"
                      variant="bare"
                      size="none"
                      onClick={() => {
                        hasMoved.current = true;
                        close();
                      }}
                      className={cn(ROW, "shrink-0 border-b border-[var(--surface-line)]")}
                    >
                      <Icon of={ChevronLeftIcon} size={18} />
                      {opened.label}
                    </Button>,

                    ...(opened.kind === "panel"
                      ? [
                          <div key="content" className="px-1 py-2">
                            {opened.content}
                          </div>,
                        ]
                      : opened.choices.map((choice) => (
                          <Button
                            key={choice.id}
                            data-highlight={choice.id}
                            variant="bare"
                            size="none"
                            role="menuitemradio"
                            aria-checked={choice.id === opened.selectedId}
                            disabled={choice.isDisabled === true || choice.isLocked === true}
                            onClick={() => {
                              opened.onSelect(choice.id);
                              close();
                            }}
                            className={cn(
                              ROW,
                              "shrink-0",
                              (choice.isDisabled === true || choice.isLocked === true) &&
                                "opacity-50",
                            )}
                          >
                            <span className={MENU.marker}>
                              {choice.id === opened.selectedId ? (
                                <span className={MENU.dot} />
                              ) : null}
                            </span>

                            {choice.icon === undefined ? null : (
                              <span className="shrink-0 text-text-muted">{choice.icon}</span>
                            )}

                            <span className={MENU.itemLabel}>{choice.label}</span>

                            {choice.detail === undefined ? null : (
                              <span className={MENU.detail}>{choice.detail}</span>
                            )}

                            {choice.isLocked === true ? (
                              <Icon
                                of={LockFilledIcon}
                                size={14}
                                tone="muted"
                                className="shrink-0"
                              />
                            ) : null}
                          </Button>
                        ))),
                  ]}
            </MenuPages>
          </div>
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
};

SettingsMenu.displayName = "SettingsMenu";

export { SettingsMenu };
