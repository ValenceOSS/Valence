import { useState } from "react";
import { Check as CheckIcon, ChevronDown as ChevronDownIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import { FEATURE_GROUPS } from "@ValenceLanding/content/features/FEATURE_GROUPS";

const FOLD =
  "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

const OPEN = "grid-rows-[1fr] opacity-100";

const ROW = "max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto]";

const LINE = "border-t border-border/50";

const SHUT = "grid-rows-[0fr] opacity-0";

/**
 * Every feature in one compact table under area headings that open and close, the first open to
 * begin with, giving each feature's name, what it does, and a tick when it is on from the start or
 * a muted No with where to turn it on. On a phone each feature stacks, its name and tick on one line
 * with what it does running the full width beneath.
 */
const FeaturesTable = () => {
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(
    () => new Set(FEATURE_GROUPS[0] === undefined ? [] : [FEATURE_GROUPS[0].id]),
  );

  const toggle = (id: string) => {
    setOpenIds((previous) => {
      const next = new Set(previous);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  };

  return (
    <table className="w-full border-collapse text-base max-sm:block">
      <thead className="max-sm:block">
        <tr className={cn(ROW, "text-sm text-muted")}>
          <th scope="col" className="py-3 pe-4 text-start sm:w-1/4 font-medium">
            Feature
          </th>
          <th scope="col" className="py-3 pe-4 text-start font-medium max-sm:sr-only">
            Description
          </th>
          <th scope="col" className="py-3 text-start font-medium sm:w-1/5">
            Enabled by default
          </th>
        </tr>
      </thead>
      {FEATURE_GROUPS.map((group) => {
        const isOpen = openIds.has(group.id);

        return (
          <tbody key={group.id} className="max-sm:block">
            <tr className="border-t border-border max-sm:block">
              <th
                scope="rowgroup"
                colSpan={3}
                className="py-2 text-start font-normal max-sm:block max-sm:py-1"
              >
                <Button
                  variant="subtle"
                  aria-expanded={isOpen}
                  className="-mx-3.5 gap-2 text-base font-medium max-sm:h-12 max-sm:w-[calc(100%+1.75rem)] max-sm:justify-start"
                  onClick={() => {
                    toggle(group.id);
                  }}
                >
                  <Icon
                    of={ChevronDownIcon}
                    size={18}
                    className={cn(
                      "transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                      isOpen ? "" : "-rotate-90",
                    )}
                  />
                  {group.title}
                  <span className="font-normal text-muted">{group.features.length.toString()}</span>
                </Button>
              </th>
            </tr>
            {group.features.map((feature) => (
              <tr key={feature.title} inert={!isOpen} aria-hidden={!isOpen} className={ROW}>
                <th scope="row" className="p-0 text-start align-top font-medium text-text">
                  <div className={cn(FOLD, isOpen ? OPEN : SHUT)}>
                    <div className="min-h-0 overflow-hidden">
                      <div className={cn(LINE, "pb-1 pe-4 pt-3.5 sm:pb-3.5 sm:ps-6")}>
                        {feature.title}
                      </div>
                    </div>
                  </div>
                </th>
                <td className="p-0 align-top text-muted max-sm:col-span-2 max-sm:row-start-2">
                  <div className={cn(FOLD, isOpen ? OPEN : SHUT)}>
                    <div className="min-h-0 overflow-hidden">
                      <div className="text-pretty pb-4 sm:border-t sm:border-border/50 sm:pb-3.5 sm:pe-4 sm:pt-3.5 max-sm:text-[0.9375rem] max-sm:leading-normal">
                        {feature.description}
                        {feature.turnOn === undefined ? null : (
                          <span className="mt-1.5 block text-sm text-text sm:hidden">
                            To turn it on: {feature.turnOn}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="p-0 align-top">
                  <div className={cn(FOLD, isOpen ? OPEN : SHUT)}>
                    <div className="min-h-0 overflow-hidden">
                      <div
                        className={cn(
                          LINE,
                          "flex flex-col items-end gap-1 pt-3.5 sm:items-start sm:pb-3.5",
                        )}
                      >
                        {feature.isOnByDefault ? (
                          <span className="inline-flex text-accent">
                            <Icon of={CheckIcon} size={20} label="Yes" />
                          </span>
                        ) : (
                          <span className="text-muted">No</span>
                        )}
                        {feature.turnOn === undefined ? null : (
                          <span className="text-xs text-muted max-sm:hidden">{feature.turnOn}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        );
      })}
    </table>
  );
};

FeaturesTable.displayName = "FeaturesTable";

export { FeaturesTable };
