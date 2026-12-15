import { useState } from 'react';
import { Check as CheckIcon, ChevronDown as ChevronDownIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { cn } from '@ValenceUI/cn';
import { FEATURE_GROUPS } from '@ValenceLanding/content/features/FEATURE_GROUPS';

const FOLD =
  'grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none';

const OPEN = 'grid-rows-[1fr] opacity-100';

const SHUT = 'grid-rows-[0fr] opacity-0';

/**
 * Every feature in one compact table under area headings that open and close, the first open to
 * begin with, giving each feature's name, what it does, and a tick when it is on from the start or
 * a muted No with where to turn it on.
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
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] border-collapse text-base">
        <thead>
          <tr className="text-sm text-text-muted">
            <th scope="col" className="w-1/4 py-3 pe-4 text-start font-medium">
              Feature
            </th>
            <th scope="col" className="py-3 pe-4 text-start font-medium">
              Description
            </th>
            <th scope="col" className="w-1/5 py-3 text-start font-medium">
              Enabled by default
            </th>
          </tr>
        </thead>
        {FEATURE_GROUPS.map((group) => {
          const isOpen = openIds.has(group.id);

          return (
            <tbody key={group.id}>
              <tr className="border-t border-border">
                <th scope="rowgroup" colSpan={3} className="py-2 text-start font-normal">
                  <Button
                    variant="subtle"
                    size="lg"
                    hasTooltip={false}
                    aria-expanded={isOpen}
                    className="-mx-3.5 gap-2 text-base font-medium"
                    onClick={() => {
                      toggle(group.id);
                    }}
                  >
                    <Icon
                      of={ChevronDownIcon}
                      size={14}
                      className={cn(
                        'transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]',
                        isOpen ? '' : '-rotate-90',
                      )}
                    />
                    {group.title}
                    <span className="font-normal text-text-muted">
                      {group.features.length.toString()}
                    </span>
                  </Button>
                </th>
              </tr>
              {group.features.map((feature) => (
                <tr
                  key={feature.title}
                  inert={!isOpen}
                  aria-hidden={!isOpen}
                  className={cn(
                    'border-t transition-colors duration-300 motion-reduce:transition-none',
                    isOpen ? 'border-border/50' : 'border-transparent',
                  )}
                >
                  <th scope="row" className="p-0 text-start align-top font-medium text-text">
                    <div className={cn(FOLD, isOpen ? OPEN : SHUT)}>
                      <div className="min-h-0 overflow-hidden">
                        <div className="py-3.5 pe-4 ps-6">{feature.title}</div>
                      </div>
                    </div>
                  </th>
                  <td className="p-0 align-top text-text-muted">
                    <div className={cn(FOLD, isOpen ? OPEN : SHUT)}>
                      <div className="min-h-0 overflow-hidden">
                        <div className="text-pretty py-3.5 pe-4">{feature.description}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-0 align-top">
                    <div className={cn(FOLD, isOpen ? OPEN : SHUT)}>
                      <div className="min-h-0 overflow-hidden">
                        <div className="flex flex-col items-start gap-1 py-3.5">
                          {feature.isOnByDefault ? (
                            <span className="inline-flex text-accent">
                              <Icon of={CheckIcon} size={20} label="Yes" />
                            </span>
                          ) : (
                            <span className="text-text-muted">No</span>
                          )}
                          {feature.turnOn === undefined ? null : (
                            <span className="text-xs text-text-muted">{feature.turnOn}</span>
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
    </div>
  );
};

FeaturesTable.displayName = 'FeaturesTable';

export { FeaturesTable };
