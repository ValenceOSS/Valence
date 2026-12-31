import { Popover as BasePopover } from "@base-ui/react/popover";
import { ListRowAnswerContext } from "@ValenceLabs/core/components/ListRow/ListRowAnswerContext";
import { useLayoutEffect, useRef, useState } from "react";
import { closeMorph } from "@ValenceLabs/core/animations/closeMorph";
import { openMorph } from "@ValenceLabs/core/animations/openMorph";
import { useSteadyAnchor } from "@ValenceLabs/core/components/Dropdown/useSteadyAnchor";
import type { PopoverProps } from "@ValenceLabs/core/components/Popover/Popover.types";
import "@ValenceLabs/core/components/Dropdown/dropdown.css";
import { cn } from "@ValenceLabs/core/functions/cn";
import { usePortalContainer } from "@ValenceLabs/core/functions/usePortalContainer";

/** A panel hung off the control that opened it, for something richer than a menu such as a form or a list with its own controls, which grows out of its trigger like a menu does and stays on screen wherever that trigger is. Without padding, what it holds runs to its edges. */
const Popover = ({
  trigger,
  label,
  title,
  actions,
  children,
  open,
  onOpenChange,
  side = "bottom",
  align = "end",
  offset = 8,
  className,
  padding = "md",
}: PopoverProps) => {
  const home = usePortalContainer();
  const [inner, setInner] = useState(false);
  const shown = open ?? inner;
  const anchor = useRef<HTMLElement | null>(null);
  const popup = useRef<HTMLDivElement | null>(null);
  const steady = useSteadyAnchor(anchor);
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const opened = useRef(false);
  useLayoutEffect(() => {
    const tr = anchor.current;
    if (el === null || tr === null) return;
    if (shown) {
      if (opened.current) return;
      opened.current = true;
      tr.setAttribute("data-anchor", "");
      el.style.setProperty("opacity", "0");
      requestAnimationFrame(() => {
        el.style.removeProperty("opacity");
        if (opened.current) openMorph(el, tr);
      });
      return;
    }
    if (!opened.current) return;
    opened.current = false;
    closeMorph(el, tr).finished.then(
      () => tr.removeAttribute("data-anchor"),
      () => undefined,
    );
  }, [shown, el]);
  useLayoutEffect(() => () => anchor.current?.removeAttribute("data-anchor"), []);
  return (
    <BasePopover.Root
      open={shown}
      onOpenChange={(next) => {
        setInner(next);
        onOpenChange?.(next);
      }}
    >
      <BasePopover.Trigger
        render={trigger}
        ref={(node: HTMLElement | null) => {
          anchor.current = node;
        }}
      />
      <BasePopover.Portal container={home}>
        <BasePopover.Positioner
          anchor={steady}
          className="z-55 outline-0 [filter:var(--popover-shadow)]"
          side={side}
          align={align}
          sideOffset={offset}
          collisionPadding={12}
          collisionAvoidance={{ side: "flip", align: "shift", fallbackAxisSide: "none" }}
        >
          <BasePopover.Popup
            ref={(node: HTMLDivElement | null) => {
              popup.current = node;
              setEl(node);
            }}
            initialFocus={popup}
            aria-label={title === undefined ? label : undefined}
            className={cn(
              "flex max-h-[min(70vh,var(--available-height))] max-w-[min(24rem,calc(100vw-24px))] min-w-60 flex-col overflow-hidden",
              "rounded-[calc(var(--item-r)+6px)] border border-border bg-raised font-sans text-[14px] leading-[1.4] text-text outline-0 will-change-[transform,clip-path] [--item-r:calc(34px*var(--round))]",
              "*:animate-[rise_0.25s_ease-out_both] [&>*+*]:[animation-delay:30ms] motion-reduce:*:[animation-name:fade]",
              className,
            )}
          >
            {title === undefined ? null : (
              <div className="flex shrink-0 items-center justify-between gap-2 pt-2.5 pe-2.5 pb-1 ps-3.5">
                <BasePopover.Title className="m-0 text-[15px] font-semibold tracking-[-0.01em]">
                  {title}
                </BasePopover.Title>
                {actions}
              </div>
            )}
            <div
              className={cn(
                "v-popover-body min-h-0 overflow-y-auto overscroll-contain",
                padding === "none" ? "" : "px-3.5 pt-3 pb-3.5",
                padding !== "none" && title !== undefined && "pt-2",
              )}
            >
              <ListRowAnswerContext value={false}>{children}</ListRowAnswerContext>
            </div>
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
};
Popover.displayName = "Popover";

export { Popover };
