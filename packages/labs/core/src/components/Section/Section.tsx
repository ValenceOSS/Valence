import { useId } from 'react';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import type { SectionProps } from './Section.types';
import './section.css';

/** A part of a page with a heading, laid flat on the page with no box of its own, so it's never a card and can't end up as a card inside one. */
const Section = ({
  title,
  actions,
  tabs,
  children,
  size = 'quiet',
  inset = false,
  className,
}: SectionProps) => {
  const heading = useId();
  return (
    <section
      aria-labelledby={heading}
      className={['v-section', className].filter(Boolean).join(' ')}
      data-size={size}
    >
      <header className="v-section-head" data-tabbed={tabs === undefined ? undefined : ''}>
        <div className="v-section-headline">
          <h2 id={heading} className="v-section-title">
            {title}
          </h2>
          {actions === undefined ? null : <div className="v-section-actions">{actions}</div>}
        </div>
        {tabs === undefined ? null : <div className="v-section-tabs">{tabs}</div>}
      </header>
      {inset ? (
        <Card look="well" padding="sm" className="v-section-well">
          {children}
        </Card>
      ) : (
        children
      )}
    </section>
  );
};
Section.displayName = 'Section';

export { Section };
