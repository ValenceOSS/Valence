import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import { ChevronDown } from '@keyline-icons/react';
import { useLayoutEffect, useRef, useState } from 'react';
import type { AccordionProps } from './Accordion.types';
import './accordion.css';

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
      className={['v-acc', className].filter(Boolean).join(' ')}
      value={open === null ? [] : [open]}
      onValueChange={(next) => setOpen(next.length === 0 ? null : String(next[next.length - 1]))}
    >
      <span
        className="v-acc-panel"
        aria-hidden="true"
        data-shown={box !== null || undefined}
        style={box === null ? undefined : { translate: `0 ${box.top}px`, height: box.height }}
      />
      {items.map((item) => (
        <BaseAccordion.Item
          key={item.value}
          value={item.value}
          className="v-acc-item"
          data-entry={item.value}
        >
          <BaseAccordion.Header className="v-acc-header">
            <BaseAccordion.Trigger className="v-acc-trigger">
              <span className="v-acc-title">{item.title}</span>
              <ChevronDown className="v-acc-chevron" aria-hidden="true" />
            </BaseAccordion.Trigger>
          </BaseAccordion.Header>
          <BaseAccordion.Panel className="v-acc-answer">
            <div className="v-acc-body">{item.children}</div>
          </BaseAccordion.Panel>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  );
};
Accordion.displayName = 'Accordion';

export { Accordion };
