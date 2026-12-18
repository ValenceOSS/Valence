import type { ListGroupProps } from '@ValenceLabs/core/components/List/List.types';
import { cn } from '@ValenceLabs/core/functions/cn';
import { listDescriptionStyles } from '@ValenceLabs/core/components/ListRow/listDescriptionStyles';
import { listRowStyles } from '@ValenceLabs/core/components/ListRow/listRowStyles';
import { listTitleStyles } from '@ValenceLabs/core/components/ListRow/listTitleStyles';
import { listWordsStyles } from '@ValenceLabs/core/components/ListRow/listWordsStyles';

/** A setting answered in several fields rather than one control, with the fields side by side beneath it where there's room. */
const ListGroup = ({ title, description, children, className }: ListGroupProps) => (
  <fieldset className={cn(listRowStyles(), 'flex-wrap items-start', className)}>
    <legend className="absolute size-px overflow-hidden [clip-path:inset(50%)] whitespace-nowrap">
      {title}
    </legend>
    <div className={cn(listWordsStyles(), 'flex-[1_1_100%]')}>
      <p className={listTitleStyles()} aria-hidden="true">
        {title}
      </p>
      {description === undefined ? null : <p className={listDescriptionStyles()}>{description}</p>}
    </div>
    <div className="grid flex-[1_1_100%] grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-3">
      {children}
    </div>
  </fieldset>
);
ListGroup.displayName = 'ListGroup';

export { ListGroup };
