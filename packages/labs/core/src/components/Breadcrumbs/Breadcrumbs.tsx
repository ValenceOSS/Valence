import { ChevronRight } from '@keyline-icons/react/fill';
import { MoreHorizontal } from '@keyline-icons/react';
import { Fragment, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { BreadcrumbsItem } from '@ValenceLabs/core/components/Breadcrumbs/components/BreadcrumbsItem/BreadcrumbsItem';
import { foldCrumbs } from './foldCrumbs';
import type { BreadcrumbsProps } from './Breadcrumbs.types';
import './breadcrumbs.css';

/** The trail from the top of a place down to where you are, folding its middle into a menu when it runs long and scrolling to keep the end in view. */
const Breadcrumbs = ({
  label,
  crumbs,
  onNavigate,
  size = 'xs',
  most = 5,
  moreLabel = 'More of the path',
  className,
}: BreadcrumbsProps) => {
  const row = useRef<HTMLOListElement>(null);
  const { lead, folded, tail } = foldCrumbs(crumbs, most);
  const last = crumbs[crumbs.length - 1]?.value;
  useLayoutEffect(() => {
    const el = row.current;
    if (el !== null)
      el.scrollLeft = getComputedStyle(el).direction === 'rtl' ? -el.scrollWidth : el.scrollWidth;
  }, [last]);
  const step = (key: string, first: boolean, node: ReactNode) => (
    <li key={key} className="v-crumbs-step">
      {first ? null : <ChevronRight className="v-crumbs-sep" aria-hidden="true" />}
      {node}
    </li>
  );
  return (
    <nav
      aria-label={label}
      className={['v-crumbs', className].filter(Boolean).join(' ')}
      data-size={size}
    >
      <ol ref={row} className="v-crumbs-row">
        {lead.map((c) =>
          step(
            c.value,
            true,
            <BreadcrumbsItem crumb={c} here={false} size={size} onNavigate={onNavigate} />,
          ),
        )}
        {folded.length === 0
          ? null
          : step(
              'folded',
              false,
              <Button
                variant="ghost"
                size={size}
                icon={MoreHorizontal}
                label={moreLabel}
                className="v-crumb"
              >
                <ButtonMenu align="start">
                  {folded.map((c) => (
                    <DropdownItem key={c.value} icon={c.icon} onClick={() => onNavigate?.(c.value)}>
                      {c.label}
                    </DropdownItem>
                  ))}
                </ButtonMenu>
              </Button>,
            )}
        {tail.map((c, at) => (
          <Fragment key={c.value}>
            {step(
              c.value,
              lead.length === 0 && at === 0,
              <BreadcrumbsItem
                crumb={c}
                here={c.value === last}
                size={size}
                onNavigate={onNavigate}
              />,
            )}
          </Fragment>
        ))}
      </ol>
    </nav>
  );
};
Breadcrumbs.displayName = 'Breadcrumbs';

export { Breadcrumbs };
