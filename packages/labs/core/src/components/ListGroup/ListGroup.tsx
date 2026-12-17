import type { ListGroupProps } from '@ValenceLabs/core/components/List/List.types';

/** A setting answered in several fields rather than one control, with the fields side by side beneath it where there's room. */
const ListGroup = ({ title, description, children, className }: ListGroupProps) => (
  <fieldset className={['v-list-row', 'v-list-group', className].filter(Boolean).join(' ')}>
    <legend className="v-list-legend">{title}</legend>
    <div className="v-list-words">
      <p className="v-list-title" aria-hidden="true">
        {title}
      </p>
      {description === undefined ? null : <p className="v-list-description">{description}</p>}
    </div>
    <div className="v-list-fields">{children}</div>
  </fieldset>
);
ListGroup.displayName = 'ListGroup';

export { ListGroup };
