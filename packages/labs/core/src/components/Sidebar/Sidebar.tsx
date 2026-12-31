import { useEffect, useRef, useState } from "react";
import { SidebarGroup } from "@ValenceLabs/core/components/Sidebar/components/SidebarGroup/SidebarGroup";
import { SidebarToggle } from "@ValenceLabs/core/components/Sidebar/components/SidebarToggle/SidebarToggle";
import { useEdgeFade } from "@ValenceLabs/core/components/Sidebar/useEdgeFade";
import { useGlide } from "@ValenceLabs/core/components/Sidebar/useGlide";
import type { SidebarProps } from "@ValenceLabs/core/components/Sidebar/Sidebar.types";
import { TooltipGroup } from "@ValenceLabs/core/components/TooltipGroup/TooltipGroup";
import "@ValenceLabs/core/components/Sidebar/sidebar.css";
import { cn } from "@ValenceLabs/core/functions/cn";
import { reduced } from "@ValenceLabs/core/animations/reduced";

/** The app's side navigation, with a header, a lead such as a search under it, and a footer around its places: groups of places with a wash that follows the pointer, a rail it can tuck into, and edges that fade while it scrolls. */
const Sidebar = ({
  label,
  groups,
  value,
  onNavigate,
  state = "open",
  onStateChange,
  look = "flush",
  layout = "list",
  placement = "side",
  header,
  lead,
  footer,
  className,
}: SidebarProps) => {
  const [pointed, setPointed] = useState<string | null>(null);
  const lit = pointed ?? value;
  const top = placement === "top";
  const rail = !top && state === "rail";
  const scroller = useRef<HTMLDivElement>(null);
  const wash = useGlide(scroller, lit);
  const tick = useGlide(scroller, value);
  const point = (next: string | null) => {
    wash.remember();
    setPointed(next);
  };
  const edges = useEdgeFade(scroller);
  const chosenHere = useRef(false);
  useEffect(() => {
    if (chosenHere.current) {
      chosenHere.current = false;
      return;
    }
    scroller.current?.querySelector("[data-current]")?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: reduced() ? "auto" : "smooth",
    });
  }, [value]);
  const go = (next: string) => {
    chosenHere.current = true;
    tick.remember();
    onNavigate(next);
  };
  return (
    <nav
      aria-label={label}
      inert={(!top && state === "hidden") || undefined}
      className={cn(
        "v-side flex h-full min-h-0 w-(--w) flex-col overflow-clip py-3 font-sans [--w:240px] [--rail:64px] [--item:34px] [--r:calc(var(--item)*var(--round))] [transition:width_0.26s_cubic-bezier(0.23,1,0.32,1),margin_0.26s_cubic-bezier(0.23,1,0.32,1),opacity_0.2s_ease] motion-reduce:[transition:opacity_0.15s_ease] data-[state=rail]:w-(--rail) data-[state=hidden]:w-0 data-[state=hidden]:opacity-0 data-[look=floating]:h-auto data-[look=floating]:self-stretch data-[look=floating]:[margin:16px_0_16px_16px] data-[look=floating]:[border:1px_solid_var(--color-border)] data-[look=floating]:rounded-[calc(28px*var(--round))] data-[look=floating]:bg-(--color-raised) data-[look=floating]:[box-shadow:var(--side-shadow)] [&[data-look=floating][data-state=hidden]]:mx-0 [&[data-look=floating][data-state=hidden]]:[border-width:0] data-[layout=cards]:[--item:40px] data-[placement=top]:h-auto data-[placement=top]:w-full data-[placement=top]:flex-col data-[placement=top]:p-0",
        className,
      )}
      data-state={top ? "open" : state}
      data-look={look}
      data-layout={top ? "list" : layout}
      data-placement={placement}
    >
      {header === undefined && (onStateChange === undefined || top) ? null : (
        <div className="flex h-10 w-(--w) shrink-0 items-center justify-between gap-2 [padding-inline:14px_10px] [.v-side[data-state=rail]_&]:w-(--rail) [.v-side[data-state=rail]_&]:justify-center [.v-side[data-state=rail]_&]:[padding-inline:0] [.v-side[data-placement=top]_&]:h-[60px] [.v-side[data-placement=top]_&]:w-full [.v-side[data-placement=top]_&]:[padding-inline:20px_14px] [.v-side[data-placement=top]_&]:[border-block-end:1px_solid_var(--color-line)]">
          {header === undefined || rail ? null : (
            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden font-[650] whitespace-nowrap">
              {header}
            </div>
          )}
          {onStateChange === undefined || top ? null : (
            <SidebarToggle open={!rail} onToggle={() => onStateChange(rail ? "open" : "rail")} />
          )}
        </div>
      )}
      {lead === undefined || top || rail ? null : (
        <div className="w-(--w) shrink-0 [padding:8px_12px_0]">{lead}</div>
      )}
      <div
        ref={scroller}
        className="relative flex min-h-0 w-(--w) flex-1 flex-col gap-[18px] overflow-y-auto [padding:16px_12px_8px] [scrollbar-width:none] [--fade-top:0px] [--fade-bottom:0px] [mask-image:linear-gradient(to_bottom,transparent_0,var(--color-black)_var(--fade-top),var(--color-black)_calc(100%_-_var(--fade-bottom)),transparent_100%)] [transition:--fade-top_0.2s_ease,--fade-bottom_0.2s_ease] data-above:[--fade-top:24px] data-below:[--fade-bottom:48px] [.v-side[data-state=rail]_&]:w-(--rail) [.v-side[data-state=rail]_&]:gap-2.5 [.v-side[data-state=rail]_&]:px-3 [.v-side[data-layout=cards]_&&]:gap-3.5 [.v-side[data-placement=top]_&]:w-full [.v-side[data-placement=top]_&]:flex-row [.v-side[data-placement=top]_&]:items-center [.v-side[data-placement=top]_&]:gap-0 [.v-side[data-placement=top]_&]:overflow-x-auto [.v-side[data-placement=top]_&]:overflow-y-hidden [.v-side[data-placement=top]_&]:[padding:10px_12px] [.v-side[data-placement=top]_&]:[border-block-end:1px_solid_var(--color-line)] [.v-side[data-placement=top]_&]:[mask-image:none]"
        data-above={edges.above || undefined}
        data-below={edges.below || undefined}
        onPointerLeave={() => point(null)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) point(null);
        }}
      >
        <TooltipGroup side="inline-end">
          {groups.map((group) => (
            <SidebarGroup
              key={group.id}
              {...group}
              value={value}
              lit={lit}
              rail={rail}
              cards={!top && layout === "cards"}
              washRef={wash.mark}
              tickRef={tick.mark}
              onNavigate={go}
              onPoint={(next) => {
                if (next !== pointed) point(next);
              }}
            />
          ))}
        </TooltipGroup>
      </div>
      {footer === undefined || top || rail ? null : (
        <div className="flex w-(--w) shrink-0 flex-col gap-2 [padding:12px_12px_0] [.v-side[data-state=rail]_&]:w-(--rail) [.v-side[data-state=rail]_&]:items-center">
          {footer}
        </div>
      )}
    </nav>
  );
};
Sidebar.displayName = "Sidebar";

export { Sidebar };
