import { Button } from '@ValenceLabs/core/components/Button/Button';
import { useId } from 'react';
import type { CardProps } from './Card.types';
import './card.css';

/** The surface things sit on, in one of five finishes, with an optional heading and actions held above its content. */
const Card = ({
  children,
  look = 'shell',
  title,
  actions,
  tabs,
  padding = 'md',
  compact = false,
  highlighted = false,
  onPress,
  label,
  className,
}: CardProps) => {
  const heading = useId();
  const headed = title !== undefined || actions !== undefined || tabs !== undefined;
  const body =
    children === undefined ? null : (
      <div className="v-card-body" data-padding={padding}>
        {children}
      </div>
    );
  const head = headed ? (
    <header className="v-card-head" data-tabbed={tabs === undefined ? undefined : ''}>
      {title === undefined && actions === undefined ? null : (
        <div className="v-card-headline">
          {title === undefined ? null : (
            <h3 id={heading} className="v-card-title">
              {title}
            </h3>
          )}
          {actions === undefined ? null : <div className="v-card-actions">{actions}</div>}
        </div>
      )}
      {tabs === undefined ? null : <div className="v-card-tabs">{tabs}</div>}
    </header>
  ) : null;
  const look_ = {
    'data-look': look,
    'data-compact': compact ? '' : undefined,
    'data-highlighted': highlighted ? '' : undefined,
  };
  const classes = ['v-card', className].filter(Boolean).join(' ');
  if (onPress !== undefined) {
    return (
      <Button
        variant="plain"
        morph={false}
        tooltip={false}
        className={classes}
        {...look_}
        data-pressable=""
        aria-label={label}
        onClick={onPress}
      >
        {head}
        {body}
      </Button>
    );
  }
  return (
    <section
      className={classes}
      {...look_}
      aria-labelledby={title === undefined ? undefined : heading}
      aria-label={title === undefined ? label : undefined}
    >
      {head}
      {body}
    </section>
  );
};
Card.displayName = 'Card';

export { Card };
