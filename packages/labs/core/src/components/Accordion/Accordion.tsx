import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import { ChevronDown } from "@keyline-icons/react";
import { useLayoutEffect, useRef, useState } from "react";
import type { AccordionProps } from "@ValenceLabs/core/components/Accordion/Accordion.types";
import { cn } from "@ValenceLabs/core/functions/cn";

type Box = { top: number; height: number };

/** Questions that open one at a time, with a single panel behind them that slides to the one opened and grows or shrinks to fit its answer, the answer moving in with it. */
const Accordion = ({ items, defaultValue = null, className }: AccordionProps) => {
  const [open, setOpen] = useState<string | null>(defaultValue);
  const [box, setBox] = useState<Box | null>(null);
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = list.current;
    const item =
      open === null ? null : root?.querySelector<HTMLElement>(`[data-entry="${CSS.escape(open)}"]`);
    if (root === null || item === null || item === undefined) {
      setBox(null);
      return undefined;
    }
    const measure = () => setBox({ top: item.offsetTop, height: item.offsetHeight });
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(item);
    return () => watch.disconnect();
  }, [open]);
  return (
    <BaseAccordion.Root
      ref={list}
      className={cn(
        "relative flex flex-col rounded-[calc(28px*var(--round))] border border-border bg-surface p-2 font-sans text-text [--acc-ease:cubic-bezier(0.32,0.72,0,1)]",
        className,
      )}
      value={open === null ? [] : [open]}
      onValueChange={(next) => setOpen(next.length === 0 ? null : String(next[next.length - 1]))}
    >
      <span
        className="pointer-events-none absolute inset-x-2 top-0 rounded-[calc(20px*var(--round))] bg-wash opacity-0 transition-[translate,height,opacity] duration-[0.3s,0.3s,0.14s] ease-[var(--acc-ease),var(--acc-ease),var(--ease-out)] data-shown:opacity-100 motion-reduce:transition-opacity motion-reduce:duration-[0.14s] motion-reduce:ease-[ease]"
        aria-hidden="true"
        data-shown={box !== null || undefined}
        style={box === null ? undefined : { translate: `0 ${box.top}px`, height: box.height }}
      />
      {items.map((item) => (
        <BaseAccordion.Item
          key={item.value}
          value={item.value}
          className="relative"
          data-entry={item.value}
        >
          <BaseAccordion.Header className="m-0">
            <BaseAccordion.Trigger className="group/trigger m-0 flex min-h-13 w-full cursor-pointer items-center justify-between gap-4 rounded-[calc(20px*var(--round))] border-0 bg-transparent px-4 py-3.5 text-start text-(length:--text-md) font-medium [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
              <span className="min-w-0">{item.title}</span>
              <ChevronDown
                className="size-[18px] flex-none text-muted transition-[rotate] duration-300 ease-(--acc-ease) group-data-panel-open/trigger:rotate-180 pointer-fine:group-not-data-panel-open/trigger:group-hover/trigger:text-text motion-reduce:transition-none motion-reduce:duration-0 motion-reduce:ease-[ease]"
                aria-hidden="true"
              />
            </BaseAccordion.Trigger>
          </BaseAccordion.Header>
          <BaseAccordion.Panel className="group/answer h-(--accordion-panel-height) overflow-hidden transition-[height] duration-300 ease-(--acc-ease) data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none motion-reduce:duration-0 motion-reduce:ease-[ease]">
            <div className="px-4 pb-4 text-(length:--text-base) leading-(--leading-normal) text-muted transition-[translate,opacity] duration-[0.3s,0.2s] ease-[var(--acc-ease),var(--ease-out)] group-data-ending-style/answer:-translate-y-2 group-data-ending-style/answer:opacity-0 group-data-ending-style/answer:duration-[0.14s] group-data-starting-style/answer:-translate-y-2 group-data-starting-style/answer:opacity-0 motion-reduce:translate-none! motion-reduce:transition-opacity motion-reduce:duration-[0.14s] motion-reduce:ease-[ease] [&_b]:font-semibold [&_b]:text-text">
              {item.children}
            </div>
          </BaseAccordion.Panel>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  );
};
Accordion.displayName = "Accordion";

export { Accordion };
