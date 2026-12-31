import * as RadixMenu from "@radix-ui/react-dropdown-menu";
import { MoreHorizontal as MoreHorizontalIcon } from "@keyline-icons/react";
import { cn } from "@ValenceUI/cn";
import { PLAY_FACE } from "@ValenceUI/tokens/PLAY_FACE";
import { JOINED_LOOKS } from "@ValenceUI/tokens/joinedLooks";
import { buttonStyles } from "@ValenceUI/Button/buttonStyles";
import { Icon } from "@ValenceUI/Icon";
import { POPUP_MOTION, PRESS_MOTION } from "@ValenceUI/animations/motion";
import { MENU } from "@ValenceUI/tokens/menu";
import { MenuItemFace } from "@ValenceUI/MenuItemFace";
import { HoverHighlight } from "@ValenceUI/HoverHighlight";
import { useSlidingHighlight } from "@ValenceUI/useSlidingHighlight";
import { usePortalContainer } from "@ValenceUI/usePortalContainer";
import { separateDestructive } from "@ValenceUI/separateDestructive";
import { MenuTiles } from "@ValenceUI/MenuTiles";
import type { ActionMenuProps, ActionMenuSize } from "@ValenceUI/ActionMenu.types";

const TRIGGER_SIZES: Record<ActionMenuSize, string> = {
  sm: "size-7",
  md: "size-8",
};

const LOOKS = {
  plain: "",
  face: "rounded-full hover:bg-transparent data-[state=open]:bg-transparent",
  pill: "size-auto rounded-full bg-[var(--surface-hover)] p-1 hover:bg-[var(--surface-active)] data-[state=open]:bg-[var(--surface-active)]",
  raised: cn(
    buttonStyles({ variant: "glossy", size: "none" }),
    "hover:bg-[var(--surface-active)] data-[state=open]:bg-[var(--surface-active)]",
  ),
  labelled: cn(
    buttonStyles({ variant: "secondary", size: "xs" }),
    "w-auto hover:bg-[var(--surface-active)] data-[state=open]:bg-[var(--surface-active)]",
  ),
  segment: cn(JOINED_LOOKS.segment, "w-auto rounded-none"),
  overlay: cn(
    buttonStyles({ variant: "overlay", size: "none" }),
    "hover:bg-overlay-hover data-[state=open]:bg-overlay-hover",
  ),
  play: cn(
    buttonStyles({ variant: "confirm", size: "none" }),
    PLAY_FACE,
    "w-full data-[state=open]:brightness-95",
  ),
} as const;

/**
 * A menu of things to do — rename, rescan, delete — rather than a value to pick, which is what an
 * option menu is for. A group can hold a control of its own in place of items — a row of tabs for a
 * choice between a few, say — and items can be grouped, marked destructive so they read as dangerous before
 * they are pressed, and disabled with the reason still visible.
 *
 * An item that is already what it would make so — the profile watching, in a list of them — is
 * marked with a tick, and read out as the current one.
 *
 * An item that needs explaining carries a hint, drawn as an information mark that says it on hover,
 * rather than a line of small print that makes every row of the menu taller.
 *
 * Pressing it, or anything in it, is not a press on whatever it sits inside, so a menu in the row of
 * a table does not also choose the row.
 *
 * An item closes the menu on being chosen, because doing the thing is the end of the errand. An item
 * that sets a value rather than doing a thing can ask to stay open: choosing a theme and having the
 * menu vanish means anybody comparing two of them has to reopen it between each, and the menu is
 * where the answer is shown.
 *
 * @param label - What the menu is, read out to anybody who cannot see it.
 * @param trigger - The control that opens it, the row's own three dots unless told otherwise, so
 *   every menu of a row's actions opens from the same mark.
 * @param groups - The items, in groups separated by a rule. Destructive items are gathered into a
 *   group of their own at the bottom whatever order they were written in.
 * @param align - Which edge of the trigger the menu lines up with.
 * @param size - How large the trigger stands — smaller for a row's own action, standing size
 *   elsewhere.
 * @param look - Plain, lit only when pointed at; a face, which is a circle that is not lit at all,
 *   for a picture standing in as the control; raised, with a fill and an edge of its own, for a
 *   control that has to be found on a busy row; or labelled, sized to words rather than a glyph, for
 *   a menu that says what it is; a segment, one part of a joined row of them; overlay, dark and
 *   solid, for a control laid over artwork; or play, a title's wide white button, for a main
 *   action that opens a choice, keeping its face while open, its menu as wide as it is.
 * @param areGroupsCards - Whether each group stands in a card of its own, its items rows divided by
 *   a fine rule and its name a small heading above it, as a sidebar draws its groups, rather than
 *   groups divided by a rule across the menu.
 * @param onOpenChange - Told when it opens or closes, for a caller that must not vanish from under
 *   it while it is open.
 * @param className - Extra classes for the caller's own layout.
 */
const ActionMenu = ({
  label,
  trigger,
  groups,
  align = "end",
  size = "md",
  look = "plain",
  isDisabled = false,
  areGroupsCards = false,
  onOpenChange,
  className,
}: ActionMenuProps) => {
  const portalContainer = usePortalContainer();

  const { containerRef, rect, follow, clear } = useSlidingHighlight();

  return (
    <RadixMenu.Root {...(onOpenChange === undefined ? {} : { onOpenChange })}>
      <RadixMenu.Trigger
        aria-label={label}
        disabled={isDisabled}
        onClick={(event) => {
          event.stopPropagation();
        }}
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-lg outline-none",
          TRIGGER_SIZES[size],
          "text-current",
          PRESS_MOTION,
          "focus-visible:focus-ring",
          look === "play"
            ? ""
            : "hover:bg-[var(--surface-hover)] data-[state=open]:bg-[var(--surface-hover)]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          LOOKS[look],
          className,
        )}
      >
        {trigger ?? <Icon of={MoreHorizontalIcon} size={16} />}
      </RadixMenu.Trigger>

      <RadixMenu.Portal {...(portalContainer === undefined ? {} : { container: portalContainer })}>
        <RadixMenu.Content
          aria-label={label}
          sideOffset={8}
          align={align}
          data-slot="menu-content"
          onClick={(event) => {
            event.stopPropagation();
          }}
          collisionPadding={8}
          {...(look === "play"
            ? { style: { minWidth: "var(--radix-dropdown-menu-trigger-width)" } }
            : {})}
          className={cn(
            MENU.content,
            groups.some((group) => group.look === "tiles") ? "min-w-66 coarse:min-w-74" : "",
            "max-h-[min(80vh,var(--radix-dropdown-menu-content-available-height))] overflow-y-auto",
            POPUP_MOTION,
          )}
        >
          <div
            ref={containerRef}
            className="relative flex flex-col"
            onPointerMove={follow}
            onPointerLeave={clear}
            onFocusCapture={follow}
            onBlurCapture={clear}
          >
            <HoverHighlight rect={rect} radius="nested" />

            {separateDestructive(groups).map((group, index, separated) => (
              <RadixMenu.Group
                key={group.name ?? `group-${index.toString()}`}
                className={cn(
                  MENU.group,
                  index === 0 ? "" : areGroupsCards ? "mt-3" : MENU.groupAfterFirst,
                  separated[index - 1]?.look === "tiles" ? "border-t-0" : "",
                )}
              >
                {group.name === undefined ? null : (
                  <RadixMenu.Label className={areGroupsCards ? MENU.cardLabel : MENU.label}>
                    {group.name}
                  </RadixMenu.Label>
                )}

                {group.control === undefined ? null : (
                  <div className={cn("relative z-10", areGroupsCards ? "" : "px-2 py-1.5")}>
                    {group.control}
                  </div>
                )}

                {group.look === "tiles" ? (
                  <MenuTiles
                    items={group.items}
                    onLeaveRows={clear}
                    className={cn(
                      "-mx-2 coarse:-mx-2.5",
                      index === 0 ? "-mt-2 coarse:-mt-2.5" : "-mt-2",
                      index === separated.length - 1
                        ? "-mb-2 coarse:-mb-2.5"
                        : areGroupsCards
                          ? ""
                          : "-mb-2",
                    )}
                  />
                ) : null}

                {areGroupsCards && group.look !== "tiles" && group.items.length > 0 ? (
                  <div className={MENU.card}>
                    {group.items.map((item, at) => (
                      <RadixMenu.Item
                        key={item.id}
                        disabled={item.isDisabled ?? false}
                        {...(item.isCurrent === true ? { "aria-current": "true" as const } : {})}
                        onSelect={(event) => {
                          if (item.keepsOpen === true) {
                            event.preventDefault();
                          }

                          item.onChoose();
                        }}
                        className={cn(
                          MENU.cardItem,
                          at === 0 ? "" : MENU.cardItemAfterFirst,
                          item.isDestructive === true ? MENU.itemDestructive : MENU.itemPlain,
                        )}
                      >
                        <MenuItemFace item={item} />
                      </RadixMenu.Item>
                    ))}
                  </div>
                ) : null}

                {(group.look === "tiles" || areGroupsCards ? [] : group.items).map((item) => (
                  <RadixMenu.Item
                    key={item.id}
                    data-highlight={item.id}
                    disabled={item.isDisabled ?? false}
                    {...(item.isCurrent === true ? { "aria-current": "true" as const } : {})}
                    onSelect={(event) => {
                      if (item.keepsOpen === true) {
                        event.preventDefault();
                      }

                      item.onChoose();
                    }}
                    className={cn(
                      MENU.item,
                      item.isDestructive === true ? MENU.itemDestructive : MENU.itemPlain,
                    )}
                  >
                    <MenuItemFace item={item} />
                  </RadixMenu.Item>
                ))}
              </RadixMenu.Group>
            ))}
          </div>
        </RadixMenu.Content>
      </RadixMenu.Portal>
    </RadixMenu.Root>
  );
};

ActionMenu.displayName = "ActionMenu";

export { ActionMenu };
