import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import type { Crumb } from '@ValenceLabs/core/components/Breadcrumbs/Breadcrumbs.types';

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
      <span className="v-crumb-here" data-size={size} aria-current="page">
        {Solid ? <Solid className="v-ic" aria-hidden="true" /> : null}
        <span>{crumb.label}</span>
      </span>
    );
  }
  if (crumb.href !== undefined) {
    return (
      <Link
        look="bare"
        href={crumb.href}
        className="v-btn v-crumb"
        data-variant="ghost"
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
    <Button
      variant="ghost"
      size={size}
      icon={Icon}
      className="v-crumb"
      onClick={() => onNavigate?.(crumb.value)}
    >
      {crumb.label}
    </Button>
  );
};
BreadcrumbsItem.displayName = 'BreadcrumbsItem';

export { BreadcrumbsItem };
