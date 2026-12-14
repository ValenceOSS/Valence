import { ArrowRight as ArrowRightIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { DotField } from '@ValenceLanding/components/HomePage/components/DotField/DotField';
import { DEMO_URL } from '@ValenceLanding/content/DEMO_URL';
import { DOCS_URL } from '@ValenceLanding/content/DOCS_URL';

/**
 * The last word on the home page, cut down to one quiet card over a faint field of fine dots:
 * Valence's icon, whether the reader is ready, and the way to install it or look round the demo
 * first, all set in the middle.
 */
const HomeGetStarted = () => (
  <section
    id="download"
    aria-label="Get started"
    className="scroll-mt-6 bg-[var(--home-back)] px-3 pb-3"
  >
    <div className="relative isolate flex flex-col items-center gap-4 overflow-hidden rounded-2xl border border-border bg-[var(--home-card)] px-7 py-16 text-center sm:py-20">
      <DotField isShown className="absolute inset-0 -z-10 opacity-60" />
      <img
        src="/brand/valence-app-icon-light.png"
        width={512}
        height={512}
        alt=""
        draggable={false}
        className="mb-2 size-14 select-none"
      />
      <h2 className="text-balance text-3xl font-semibold tracking-[-0.02em] text-text sm:text-4xl">
        Ready to get started?
      </h2>
      <p className="max-w-md text-pretty text-[0.9375rem] leading-relaxed text-text-muted">
        Valence is free and open source. Put it on your own server in a few minutes, or look round
        the demo first.
      </p>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        <Button
          variant="confirm"
          size="xl"
          onClick={() => {
            window.location.assign(`${DOCS_URL}/start/quick-start`);
          }}
        >
          Install Valence
          <Icon of={ArrowRightIcon} size={18} />
        </Button>
        <Button
          variant="secondary"
          size="xl"
          onClick={() => {
            window.location.assign(DEMO_URL);
          }}
        >
          Try the demo
        </Button>
      </div>
    </div>
  </section>
);

HomeGetStarted.displayName = 'HomeGetStarted';

export { HomeGetStarted };
