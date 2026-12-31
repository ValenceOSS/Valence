import { cva } from "class-variance-authority";

const badgeStyles = cva(
  "v-badge inline-flex flex-none items-center justify-center rounded-[999px] align-middle font-sans leading-none font-medium whitespace-nowrap select-none",
  {
    variants: {
      tone: {
        quiet:
          "[--on:var(--color-text)] [--tone:var(--color-muted)] bg-[var(--ghost,color-mix(in_oklab,var(--color-text)_9%,transparent))] text-muted",
        ended:
          "[--on:var(--color-text)] [--tone:var(--color-muted)] bg-[var(--ghost,color-mix(in_oklab,var(--color-text)_9%,transparent))] text-muted",
        accent:
          "[--on:var(--ghost-mark-on,light-dark(var(--color-on-primary),var(--color-text)))] [--tone:var(--ghost-mark,light-dark(var(--color-primary),var(--color-field)))] bg-(--tone) text-(--on)",
        success:
          "[--ink:var(--color-success-ink)] [--on:var(--color-success-on)] [--tone:var(--color-success)] bg-(--tone) text-(--on)",
        warning:
          "[--ink:var(--color-warning-ink)] [--on:var(--color-warning-on)] [--tone:var(--color-warning)] bg-(--tone) text-(--on)",
        pending:
          "[--ink:var(--color-attention-ink)] [--on:var(--color-attention-on)] [--tone:var(--color-attention)] bg-(--tone) text-(--on)",
        error:
          "[--ink:var(--color-error-ink)] [--on:var(--color-error-on)] [--tone:var(--color-error)] bg-(--tone) text-(--on)",
        info: "[--ink:var(--color-info-ink)] [--on:var(--color-info-on)] [--tone:var(--color-info)] bg-(--tone) text-(--on)",
        working:
          "[--ink:var(--color-attention-ink)] [--on:var(--color-attention-on)] [--tone:var(--color-attention)] bg-(--tone) text-(--on)",
        contrast: "[--on:var(--color-text)] [--tone:var(--color-muted)] bg-text text-surface",
        overlay:
          "[--on:var(--color-text)] [--tone:var(--color-muted)] bg-(--badge-overlay) text-white backdrop-blur-[12px]",
        outline:
          "[--on:var(--color-text)] [--tone:var(--color-muted)] bg-transparent text-inherit [box-shadow:inset_0_0_0_1px_color-mix(in_oklab,currentColor_55%,transparent)]",
        dashed:
          "[--on:var(--color-text)] [--tone:var(--color-muted)] relative bg-transparent text-inherit [--dash:color-mix(in_oklab,currentColor_55%,transparent)] [--radius:calc(var(--h-badge,24px)/2)] [--sw:1.5px]",
        custom:
          "[--ink:color-mix(in_oklab,var(--tone)_70%,var(--color-text))] [--on:oklch(from_var(--tone)_calc(clamp(0,(0.68_-_l)*100,1)*0.78_+_0.2)_calc(c*0.35)_h)] bg-(--tone) text-(--on)",
      },
      size: {
        xs: "h-[18px] gap-[3px] px-1.5 text-[11px] leading-none",
        sm: "h-6 gap-[5px] px-2 text-[12px] leading-none",
        md: "h-7 gap-1.5 px-2.5 text-[13px] leading-none",
        count:
          "[corner-shape:round] h-4 min-w-4 gap-[3px] px-[5px] text-[10px] leading-none font-semibold",
        tally:
          "[corner-shape:round] h-5 min-w-5 gap-1 px-1.5 text-[12px] leading-none font-semibold",
      },
    },
  },
);

export { badgeStyles };
