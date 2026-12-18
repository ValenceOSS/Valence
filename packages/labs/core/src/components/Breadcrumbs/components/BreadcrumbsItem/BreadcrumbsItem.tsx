import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import type { Crumb } from '@ValenceLabs/core/components/Breadcrumbs/Breadcrumbs.types';
import { buttonStyles } from '@ValenceLabs/core/components/Button/buttonStyles';
import { cn } from '@ValenceLabs/core/functions/cn';

/** One crumb on the trail: a link when it has an address, a button otherwise, and plain text for where you are now. */
const BreadcrumbsItem = ({
  crumb,
  here,
  size,
  onNavigate,
}: {
  crumb: Crumb;
  here: boolean;
  size: 'xs' | 'sm';
  onNavigate?: ((value: string) => void) | undefined;
}) => {
  const Icon = crumb.icon;
  if (here) {
    const Solid = crumb.activeIcon ?? Icon;
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 whitespace-nowrap text-text font-semibold',
          size === 'sm' ? 'h-[30px] px-[11px] text-[13px]' : 'h-[26px] px-[9px] text-[12.5px]',
        )}
        data-size={size}
        aria-current="page"
      >
        {Solid ? <Solid className="v-ic size-[15px]" aria-hidden="true" /> : null}
        <span>{crumb.label}</span>
      </span>
    );
  }
  if (crumb.href !== undefined) {
    return (
      <Link
        look="bare"
        href={crumb.href}
        className={cn(buttonStyles({ variant: 'subtle', size, shape: 'rounded' }), 'no-underline')}
        data-variant="subtle"
        data-size={size}
        data-shape="rounded"
        onNavigate={() => onNavigate?.(crumb.value)}
      >
        {Icon ? <Icon className="v-ic" aria-hidden="true" /> : null}
        <span>{crumb.label}</span>
      </Link>
    );
  }
  return (
    <Button variant="subtle" size={size} icon={Icon} onClick={() => onNavigate?.(crumb.value)}>
      {crumb.label}
    </Button>
  );
};
BreadcrumbsItem.displayName = 'BreadcrumbsItem';

export { BreadcrumbsItem };
