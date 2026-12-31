import { cn } from "@ValenceLabs/core/functions/cn";
import { segmentStyles } from "@ValenceLabs/core/components/ToggleGroup/segmentStyles";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { useTabListLook } from "@ValenceLabs/core/components/Tabs/useTabListLook";
import type { TabProps } from "@ValenceLabs/core/components/Tabs/Tabs.types";

/** One tab in a TabList, with an optional icon that turns solid while it's active. */
const Tab = ({ value, icon: Icon, activeIcon: Active, disabled, children, label }: TabProps) => {
  const look = useTabListLook();
  const hasText = children !== undefined && children !== null && children !== false;
  return (
    <BaseTabs.Tab
      value={value}
      disabled={disabled}
      className={
        look === "underline"
          ? "v-tab [.v-tab-list[data-look=underline]_&]:relative [.v-tab-list[data-look=underline]_&]:inline-flex [.v-tab-list[data-look=underline]_&]:h-(--h) [.v-tab-list[data-look=underline]_&]:shrink-0 [.v-tab-list[data-look=underline]_&]:cursor-pointer [.v-tab-list[data-look=underline]_&]:items-center [.v-tab-list[data-look=underline]_&]:gap-1.5 [.v-tab-list[data-look=underline]_&]:p-0 [.v-tab-list[data-look=underline]_&]:[border:0] [.v-tab-list[data-look=underline]_&]:[background:none] [.v-tab-list[data-look=underline]_&]:[font:600_var(--fs)/1_var(--font-sans)] [.v-tab-list[data-look=underline]_&]:whitespace-nowrap [.v-tab-list[data-look=underline]_&]:text-muted [.v-tab-list[data-look=underline]_&]:[outline:none] [.v-tab-list[data-look=underline]_&]:[transition:color_0.15s_ease] [.v-tab-list[data-look=underline]_&_.v-ic]:size-[calc(var(--fs)+1px)] [.v-tab-list[data-look=underline]_&:hover]:text-text [.v-tab-list[data-look=underline]_&[data-active]]:text-text [.v-tab-list[data-look=underline]_&:focus-visible]:rounded-[6px] [.v-tab-list[data-look=underline]_&:focus-visible]:[box-shadow:inset_0_0_0_2px_var(--color-ring)] [.v-tab-list[data-look=underline][data-fill]_&]:flex-1 [.v-tab-list[data-look=underline][data-fill]_&]:justify-center data-disabled:cursor-not-allowed data-disabled:opacity-45"
          : cn(
              segmentStyles(),
              "v-tab [&.v-segment[data-active]]:text-[var(--ghost-mark-on,light-dark(var(--color-on-primary),var(--color-text)))] [.v-tab-list[data-tab-look=plain]_&[data-active]]:text-text",
            )
      }
      data-icon-only={!hasText && Icon !== undefined ? "" : undefined}
      aria-label={hasText ? undefined : label}
    >
      {Icon && Active ? (
        <>
          <Icon className="v-ic [.v-segment.v-tab[data-active]>&]:hidden" aria-hidden="true" />
          <Active
            className="v-ic hidden [.v-tab:not([data-active])>&]:hidden [.v-tab[data-active]>&]:block"
            aria-hidden="true"
          />
        </>
      ) : Icon ? (
        <Icon className="v-ic" aria-hidden="true" />
      ) : null}
      {hasText ? <span>{children}</span> : null}
    </BaseTabs.Tab>
  );
};
Tab.displayName = "Tab";

export { Tab };
