import type { PromiseCardProps } from "@ValenceLanding/components/PluginsPage/components/PromiseCard/PromiseCard.types";

/**
 * One thing that keeps a plugin safe, as a borderless column: a mark, a short name for the promise,
 * and a line saying what it means.
 *
 * @param title - The promise, in a few words.
 * @param text - What it means, in one line.
 * @param glyph - The mark drawn above it.
 */
const PromiseCard = ({ title, text, glyph: Glyph }: PromiseCardProps) => (
  <div className="flex h-full flex-col gap-3 border-t border-border/50 pt-5">
    <span
      aria-hidden
      className="flex size-10 items-center justify-center rounded-xl bg-[var(--surface-hover)] text-text"
    >
      <Glyph size={20} />
    </span>

    <h3 className="text-lg font-semibold tracking-[-0.01em] text-text">{title}</h3>
    <p className="max-w-xs text-[0.9375rem] leading-relaxed text-text-muted">{text}</p>
  </div>
);

PromiseCard.displayName = "PromiseCard";

export { PromiseCard };
