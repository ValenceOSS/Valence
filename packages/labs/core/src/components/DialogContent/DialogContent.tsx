import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { reduced } from '@ValenceLabs/core/animations/reduced';

const FADE_DISTANCE = 96;

/** The scrolling body of a dialog, which blurs into its foot while there's more below, and slides between steps when it's given one. */
const DialogContent = ({ children, step }: { children: ReactNode; step?: number | undefined }) => {
  const scroller = useRef<HTMLDivElement>(null);
  const blur = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const was = useRef<{ step: number | undefined; height: number }>({ step, height: 0 });
  const [shownStep, setShownStep] = useState(step);
  const [heading, setHeading] = useState<'back' | 'forward'>('forward');
  if (step !== shownStep) {
    setShownStep(step);
    setHeading(
      step !== undefined && shownStep !== undefined && step < shownStep ? 'back' : 'forward',
    );
  }
  useLayoutEffect(() => {
    const el = body.current;
    const dialog = el?.closest<HTMLElement>('.v-dialog');
    if (el === null || dialog === null || dialog === undefined) return;
    const before = was.current;
    const now = dialog.getBoundingClientRect().height;
    was.current = { step, height: now };
    if (before.step === step || before.height === 0 || reduced()) return;
    dialog.animate([{ height: `${before.height}px` }, { height: `${now}px` }], {
      duration: 280,
      easing: 'cubic-bezier(.23,1,.32,1)',
    });
  }, [step]);
  useEffect(() => {
    const el = scroller.current;
    const veil = blur.current;
    if (el === null || veil === null) return;
    const measure = () => {
      const left = el.scrollHeight - el.scrollTop - el.clientHeight;
      veil.style.setProperty('opacity', String(Math.min(Math.max(left, 0) / FADE_DISTANCE, 1)));
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    [...el.children].forEach((child) => sizes.observe(child));
    el.addEventListener('scroll', measure, { passive: true });
    measure();
    return () => {
      sizes.disconnect();
      el.removeEventListener('scroll', measure);
    };
  }, []);
  return (
    <div
      ref={body}
      className="relative flex min-h-0 flex-1 [.v-dialog[data-size=cover]_&]:[padding:0_28px] [.v-dialog[data-size=cover]_&]:justify-center [.v-dialog[data-size=cover]_&]:text-center [.v-dialog[data-size=cover]_&]:text-[length:var(--text-base)] [.v-dialog[data-size=cover]_&]:leading-(--leading-normal) [.v-dialog[data-size=cover]_&]:text-muted"
    >
      <div
        ref={scroller}
        className="v-dialog-scroll min-h-0 flex-1 overflow-y-auto overscroll-none [padding:20px_24px]"
      >
        <div
          key={step}
          className="data-heading:animate-[v-dialog-step_0.28s_cubic-bezier(0.23,1,0.32,1)] [&&[data-heading=back]]:[animation-name:v-dialog-step-back] motion-reduce:[&&&[data-heading]]:animate-[v-dialog-fade_0.2s_ease] [&&&&[data-heading]:dir(rtl)]:[animation-name:v-dialog-step-back] [&&&&&[data-heading=back]:dir(rtl)]:[animation-name:v-dialog-step] [.v-alert-dialog_.v-dialog-scroll>&]:grid [.v-alert-dialog_.v-dialog-scroll>&]:gap-4"
          data-heading={step === undefined ? undefined : heading}
        >
          {children}
        </div>
      </div>
      <div
        ref={blur}
        className="pointer-events-none absolute [inset:auto_0_0] z-1 h-16 opacity-0 [backdrop-filter:blur(12px)] [mask-image:linear-gradient(to_top,var(--color-black),transparent)] [transition:opacity_0.2s_cubic-bezier(0.23,1,0.32,1)] [.v-dialog[data-edged]_&]:bg-(--edge)"
        aria-hidden="true"
      />
    </div>
  );
};
DialogContent.displayName = 'DialogContent';

export { DialogContent };
