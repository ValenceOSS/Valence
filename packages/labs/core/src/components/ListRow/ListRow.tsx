import { useId } from 'react';
import type { ListRowProps } from '@ValenceLabs/core/components/List/List.types';

/** One setting said in two lines and answered on the right, with the control moving beneath the words when there isn't room beside them. */
const ListRow = ({
  title,
  description,
  icon: Icon,
  children,
  marked = false,
  className,
}: ListRowProps) => {
  const named = useId();
  return (
    <div
      className={['v-list-row', className].filter(Boolean).join(' ')}
      data-marked={marked ? '' : undefined}
    >
      {Icon === undefined ? null : <Icon className="v-list-icon" aria-hidden="true" />}
      <div className="v-list-words">
        <p id={named} className="v-list-title">
          {title}
        </p>
        {description === undefined ? null : <p className="v-list-description">{description}</p>}
      </div>
      {children === undefined ? null : (
        <div className="v-list-control" role="group" aria-labelledby={named}>
          {children}
        </div>
      )}
    </div>
  );
};
ListRow.displayName = 'ListRow';

export { ListRow };
