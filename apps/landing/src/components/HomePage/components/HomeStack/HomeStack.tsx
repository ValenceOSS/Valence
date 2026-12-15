import { BrandGlyph } from '@ValenceUI/BrandGlyph';
import { STACK } from '@ValenceLanding/components/HomePage/components/HomeStack/STACK';

/**
 * A strip beneath the hero naming what Valence is built with, each tool's mark and name in a row
 * that drifts slowly sideways without end and fades out at both edges, holding still for anyone
 * who asks for less motion.
 */
const HomeStack = () => (
  <section aria-label="Built with" className="overflow-hidden bg-[var(--home-paper)] py-6 sm:py-8">
    <div className="[mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
      <ul className="flex w-max animate-[stack-drift_60s_linear_infinite] motion-reduce:animate-none">
        {[...STACK, ...STACK].map((tool, index) => (
          <li
            key={`${tool.mark}-${index.toString()}`}
            aria-hidden={index >= STACK.length}
            className="flex shrink-0 items-center gap-2.5 px-6 text-[var(--home-features)]"
          >
            <BrandGlyph of={tool.mark} size={22} />
            <span className="whitespace-nowrap text-[0.9375rem] font-medium">{tool.name}</span>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

HomeStack.displayName = 'HomeStack';

export { HomeStack };
