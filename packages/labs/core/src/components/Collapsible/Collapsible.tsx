import { cn } from "@ValenceLabs/core/functions/cn";
import { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";
import { ChevronDown } from "@keyline-icons/react";
import type { CollapsibleProps } from "@ValenceLabs/core/components/Collapsible/Collapsible.types";

/** A titled part that opens and closes in place, for detail most people won't need, easing its height open and shut. */
const Collapsible = ({
  title,
  icon: Icon,
  aside,
  children,
  open,
  defaultOpen,
  onOpenChange,
  className,
}: CollapsibleProps) => (
  <BaseCollapsible.Root
    className={cn("font-sans text-text", className)}
    open={open}
    defaultOpen={defaultOpen}
    onOpenChange={onOpenChange === undefined ? undefined : (next) => onOpenChange(next)}
  >
    <BaseCollapsible.Trigger className="v-collapsible-trigger m-0 flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-[calc(36px*var(--round))] [padding:10px_12px] [border:0] [background:none] text-start text-inherit [font-family:inherit] [font-style:inherit] [font-variant:inherit] [font-stretch:inherit] [line-height:inherit] text-[14px] font-medium [-webkit-tap-highlight-color:transparent] [transition:background-color_0.15s_ease] pointer-fine:hover:bg-wash focus-visible:[outline:2px_solid_var(--color-ring)] focus-visible:-outline-offset-2">
      {Icon === undefined ? null : (
        <Icon className="size-[18px] flex-none text-muted" aria-hidden="true" />
      )}
      <span className="min-w-0 flex-1">{title}</span>
      {aside === undefined ? null : (
        <span className="flex-none text-[13px] font-normal text-muted">{aside}</span>
      )}
      <ChevronDown
        className="size-4 flex-none text-muted [transition:transform_0.25s_var(--ease-out)] motion-reduce:[transition:none] [.v-collapsible-trigger[data-panel-open]_&]:[transform:rotate(180deg)]"
        aria-hidden="true"
      />
    </BaseCollapsible.Trigger>
    <BaseCollapsible.Panel className="h-(--collapsible-panel-height) overflow-hidden [transition:height_0.28s_cubic-bezier(0.77,0,0.175,1),opacity_0.2s_ease] data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:[transition:none]">
      <div className="[padding:4px_12px_12px]">{children}</div>
    </BaseCollapsible.Panel>
  </BaseCollapsible.Root>
);
Collapsible.displayName = "Collapsible";

export { Collapsible };
