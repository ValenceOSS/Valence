import { Spinner } from '@ValenceUI/Spinner';
import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { ChevronDown as ChevronDownIcon } from '@keyline-icons/react';
import { BrandGlyph } from '@ValenceUI/BrandGlyph';
import { Icon } from '@ValenceUI/Icon';
import { Button } from '@ValenceUI/Button';
import { Link } from '@ValenceUI/Link';
import { SlidingMark } from '@ValenceUI/SlidingMark';
import { cn } from '@ValenceUI/cn';
import { stillTransition, spring } from '@ValenceUI/animations/reveal';
import { say } from '@ValenceI18n/say';
import { SidebarCount } from './components/SidebarCount/SidebarCount';
import type { SidebarGroupProps } from './SidebarGroup.types';

const TRACK = [
  'relative ms-[1.0625rem] ps-2.5',
  'before:pointer-events-none before:absolute before:inset-y-1 before:start-0 before:w-px',
  'before:bg-[color-mix(in_oklab,var(--color-text)_18%,transparent)]',
].join(' ');

/**
 * One labelled cluster of a sidebar's destinations, each drawn in its filled icon, or the mark of the
 * service it is for: foldable, so a long rail can hold many groups without holding all of them open
 * at once, or else a card of rows under a small heading, as the phone groups its settings. Ungrouped items — no `label` — are never
 * foldable, since there is nothing to name the fold after.
 *
 * @param label - What the group is, shown above its items.
 * @param count - How many things in it are waiting on somebody, shown beside its label while it is
 *   folded so they are not hidden by folding it.
 * @param items - The destinations in this group, each with how many things there are waiting on
 *   somebody, if any, and whether work is under way there, shown as a spinner.
 * @param value - Which destination is current.
 * @param onSelect - Told which destination was chosen.
 * @param markGroup - The rail-wide name the travelling highlight answers to, so it slides between
 *   items in different groups rather than jumping.
 * @param pointedAt - Which item the pointer rests on, for the whole rail.
 * @param onPointAt - Told which item the pointer now rests on, or none.
 * @param defaultIsOpen - Whether the group starts open, where nobody holds the answer for it.
 * @param isFoldable - Whether a labelled group folds, or is a card of rows that always shows them.
 * @param isOpen - Whether the group is open, for a caller that remembers it.
 * @param onOpenChange - Told when the group is opened or folded.
 * @param className - Extra classes for the caller's own layout.
 * @param style - Inline style for the caller's own layout, such as when it starts to animate.
 */
const SidebarGroup = ({
  label,
  count = 0,
  items,
  value,
  onSelect,
  markGroup,
  pointedAt,
  onPointAt,
  defaultIsOpen = true,
  isFoldable = true,
  isOpen: heldOpen,
  onOpenChange,
  isCollapsed = false,
  className,
  style,
}: SidebarGroupProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const [ownOpen, setOwnOpen] = useState(defaultIsOpen);
  const isOpen = heldOpen ?? ownOpen;
  const showsFold = label !== undefined && isFoldable;
  const isCard = !isFoldable && !isCollapsed;

  return (
    <div className={cn('flex flex-col', isCollapsed ? 'gap-1' : 'gap-1', className)} style={style}>
      {label === undefined || isCollapsed ? null : !isFoldable ? (
        <p className="px-3 pt-1 pb-0.5 text-[0.6875rem] font-medium tracking-wider text-text-muted uppercase">
          {label}
        </p>
      ) : (
        <Button
          variant="bare"
          size="none"
          aria-expanded={isOpen}
          onClick={() => {
            setOwnOpen(!isOpen);
            onOpenChange?.(!isOpen);
          }}
          className={cn(
            'group/fold flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-start text-[0.8125rem]',
            'font-medium text-text',
          )}
        >
          <Icon
            of={ChevronDownIcon}
            size={14}
            className={cn(
              'shrink-0 text-text-muted transition-[rotate,color] duration-[var(--duration-base)] ease-[var(--ease-out)]',
              'group-hover/fold:text-text',
              isOpen ? '' : '-rotate-90',
            )}
          />

          {label}

          {isOpen || count === 0 ? null : <SidebarCount count={count} />}
        </Button>
      )}

      <AnimatePresence initial={false}>
        {isCollapsed || !showsFold || isOpen ? (
          <motion.ul
            initial={showsFold && !isCollapsed ? { height: 0, opacity: 0 } : false}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={prefersReducedMotion ? stillTransition : spring}
            className={cn(
              'flex flex-col overflow-hidden',
              isCollapsed
                ? 'gap-1'
                : showsFold
                  ? cn('gap-1 pt-1', TRACK)
                  : isCard
                    ? 'rounded-2xl border border-[var(--card-face-line)] bg-[var(--card-face)] p-1'
                    : 'gap-0.5',
            )}
          >
            {items.map((item, index) => {
              const isCurrent = item.id === value;
              const isLit = item.id === (pointedAt ?? value);
              const look = cn(
                'relative isolate flex rounded-lg',
                'transition-colors duration-[var(--duration-fast)]',
                isCollapsed
                  ? 'h-10 w-10 items-center justify-center px-0'
                  : isCard
                    ? 'h-10 w-full items-center justify-start gap-3 rounded-xl px-3 text-sm'
                    : 'h-8 w-full items-center justify-start gap-2.5 px-2.5 text-[0.8125rem]',
                'font-medium',
                item.isDestructive === true
                  ? 'text-danger'
                  : isCard || isCurrent || isLit
                    ? 'text-text'
                    : 'text-text-muted',
              );
              const face = (
                <>
                  {isLit ? (
                    <SlidingMark
                      group={markGroup}
                      className={
                        isCurrent ? 'bg-[var(--surface-active)]' : 'bg-[var(--surface-hover)]'
                      }
                    />
                  ) : null}

                  <span
                    className={cn(
                      'relative z-10 flex shrink-0',
                      item.isDestructive === true
                        ? 'text-danger'
                        : isCard || isCurrent
                          ? 'text-text'
                          : 'text-text-muted',
                    )}
                  >
                    {item.brand === undefined ? (
                      <Icon of={item.activeIcon ?? item.icon} size={16} />
                    ) : (
                      <BrandGlyph of={item.brand} size={16} />
                    )}
                  </span>

                  {isCollapsed ? null : (
                    <span className="relative z-10 truncate">{item.label}</span>
                  )}

                  {item.count === undefined || item.count === 0 ? null : (
                    <SidebarCount
                      count={item.count}
                      isUrgent={item.isUrgent ?? false}
                      isDot={isCollapsed}
                    />
                  )}

                  {item.isBusy !== true || isCollapsed ? null : (
                    <span
                      className={cn(
                        'relative z-10 flex shrink-0 scale-75 opacity-50',
                        item.count === undefined || item.count === 0 ? 'ms-auto' : '',
                      )}
                    >
                      <Spinner size="xs" label={say('common.running')} />
                    </span>
                  )}
                </>
              );
              const named =
                item.count === undefined || item.count === 0
                  ? item.label
                  : say('ui.sidebarGroup.labelWaiting', {
                      label: item.label,
                      count: item.count.toString(),
                    });

              return (
                <li
                  key={item.id}
                  className={
                    showsFold && !isCollapsed
                      ? 'relative'
                      : isCard && index > 0
                        ? 'relative before:pointer-events-none before:absolute before:end-3 before:start-10 before:top-0 before:h-px before:bg-[var(--card-face-line)]'
                        : undefined
                  }
                >
                  {isCurrent && showsFold && !isCollapsed ? (
                    <SlidingMark
                      group={`${markGroup}-track`}
                      className="inset-auto -start-[0.6875rem] inset-y-1.5 z-10 w-0.5 rounded-full bg-text"
                    />
                  ) : null}

                  {item.href !== undefined && !isCollapsed ? (
                    <Link
                      href={item.href}
                      look="bare"
                      label={named}
                      isCurrent={isCurrent}
                      onPointerEnter={() => {
                        onPointAt(item.id);
                      }}
                      onFocus={() => {
                        onPointAt(item.id);
                      }}
                      onNavigate={() => {
                        onSelect(item.id);
                      }}
                      className={look}
                    >
                      {face}
                    </Link>
                  ) : (
                    <Button
                      variant="bare"
                      size="sm"
                      label={named}
                      hasTooltip={isCollapsed}
                      aria-current={isCurrent ? 'page' : undefined}
                      onPointerEnter={() => {
                        onPointAt(item.id);
                      }}
                      onFocus={() => {
                        onPointAt(item.id);
                      }}
                      onClick={() => {
                        onSelect(item.id);
                      }}
                      className={look}
                    >
                      {face}
                    </Button>
                  )}
                </li>
              );
            })}
          </motion.ul>
        ) : null}
      </AnimatePresence>
    </div>
  );
};

SidebarGroup.displayName = 'SidebarGroup';

export { SidebarGroup };
