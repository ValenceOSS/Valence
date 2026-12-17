import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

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
    if (
      before.step === step ||
      before.height === 0 ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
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
    <div ref={body} className="v-dialog-body">
      <div ref={scroller} className="v-dialog-scroll">
        <div
          key={step}
          className="v-dialog-step"
          data-heading={step === undefined ? undefined : heading}
        >
          {children}
        </div>
      </div>
      <div ref={blur} className="v-dialog-blur" aria-hidden="true" />
    </div>
  );
};
DialogContent.displayName = 'DialogContent';

export { DialogContent };
