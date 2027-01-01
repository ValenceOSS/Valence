import type { PromiseCardProps } from "@ValenceLanding/components/PluginsPage/components/PromiseCard/PromiseCard.types";

/**
 * One thing that keeps a plugin safe, as a borderless column: a mark, a short name for the promise,
 * and a line saying what it means. On a phone the mark stands beside the words.
 *
 * @param title - The promise, in a few words.
 * @param text - What it means, in one line.
 * @param glyph - The mark drawn above it.
 */
const PromiseCard = ({ title, text, glyph: Glyph }: PromiseCardProps) => (
  <div className="flex h-full gap-4 border-t border-border/50 pt-5 sm:flex-col sm:gap-3">
    <span
      aria-hidden
      className="flex size-10 shrink-0 items-center justify-center rounded-tile bg-wash text-text"
    >
      <Glyph size={20} />
    </span>

    <div className="flex min-w-0 flex-col gap-1 sm:gap-3">
      <h3 className="text-lg font-semibold tracking-[-0.01em] text-text">{title}</h3>
      <p className="text-pretty text-[0.9375rem] leading-normal text-muted sm:max-w-xs sm:leading-relaxed">
        {text}
      </p>
    </div>
  </div>
);

PromiseCard.displayName = "PromiseCard";

export { PromiseCard };
