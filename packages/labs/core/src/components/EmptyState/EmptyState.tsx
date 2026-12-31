import { Button } from "@ValenceLabs/core/components/Button/Button";
import type { EmptyStateProps } from "@ValenceLabs/core/components/EmptyState/EmptyState.types";
import { cn } from "@ValenceLabs/core/functions/cn";

/** Says why a place is empty and what would fill it, in the one shape every empty screen uses. */
const EmptyState = ({
  icon: Icon,
  title,
  detail,
  action,
  secondary,
  size = "section",
  tone = "quiet",
  footnote,
  className,
}: EmptyStateProps) => {
  const page = size === "page";
  const compact = size === "compact";
  return (
    <section
      className={cn(
        "v-empty flex flex-col items-center justify-center gap-5 px-5 py-18 text-center font-sans",
        page && "min-h-[70vh] gap-6",
        compact && "h-full gap-3.5 px-4 py-8",
        className,
      )}
      data-size={size}
      data-tone={tone}
      role={tone === "error" ? "alert" : undefined}
    >
      <Icon
        className={cn(
          "size-12 flex-none text-[color-mix(in_oklab,var(--color-muted)_70%,transparent)]",
          page && "size-14",
          compact && "size-7",
          tone === "error" && "text-error-ink",
        )}
        aria-hidden="true"
      />
      <div className="grid max-w-md gap-2">
        <h2
          className={cn(
            "m-0 font-sans text-[20px] leading-[1.25] font-semibold tracking-[-0.01em] text-balance text-text",
            page && "text-[28px] leading-[1.25]",
            compact && "text-[14px] leading-[1.25] font-medium",
          )}
        >
          {title}
        </h2>
        {detail === undefined ? null : (
          <p
            className={cn(
              "m-0 text-[14px] leading-[1.5] text-pretty text-muted",
              compact && "text-[13px] leading-[1.5]",
            )}
          >
            {detail}
          </p>
        )}
      </div>
      {action === undefined && secondary === undefined ? null : (
        <div className="mt-1 flex flex-wrap justify-center gap-2.5">
          {secondary === undefined ? null : (
            <Button
              variant="secondary"
              size={size === "compact" ? "sm" : "md"}
              icon={secondary.icon}
              loading={secondary.loading}
              onClick={secondary.onPress}
            >
              {secondary.label}
            </Button>
          )}
          {action === undefined ? null : (
            <Button
              variant="primary"
              size={size === "compact" ? "sm" : "md"}
              icon={action.icon}
              loading={action.loading}
              onClick={action.onPress}
            >
              {action.label}
            </Button>
          )}
        </div>
      )}
      {footnote === undefined ? null : (
        <p
          className={cn(
            "mt-1 mb-0 font-mono text-[11px] tracking-[0.06em] wrap-anywhere text-[color-mix(in_oklab,var(--color-muted)_75%,transparent)] uppercase select-all",
            compact && "m-0 text-[10px]",
          )}
        >
          {footnote}
        </p>
      )}
    </section>
  );
};
EmptyState.displayName = "EmptyState";

export { EmptyState };
