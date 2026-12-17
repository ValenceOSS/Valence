import { Separator as BaseSeparator } from '@base-ui/react/separator';
import type { SeparatorProps } from './Separator.types';
import './separator.css';

/** A hairline between things that belong apart: across a menu, a list or a page, or upright between tools in a bar, with a word such as "or" set into its middle when it is given one. */
const Separator = ({
  orientation = 'horizontal',
  look = 'line',
  inset = 'none',
  label,
  className,
}: SeparatorProps) => {
  const classes = ['v-sep', className].filter(Boolean).join(' ');
  if (label !== undefined && orientation === 'horizontal') {
    return (
      <div className={classes} data-labelled="" data-look={look} data-inset={inset}>
        <BaseSeparator className="v-sep-line" orientation="horizontal" />
        <span className="v-sep-label">{label}</span>
        <BaseSeparator className="v-sep-line" orientation="horizontal" />
      </div>
    );
  }
  return (
    <BaseSeparator
      className={classes}
      orientation={orientation}
      data-look={look}
      data-inset={inset}
    />
  );
};
Separator.displayName = 'Separator';

export { Separator };
