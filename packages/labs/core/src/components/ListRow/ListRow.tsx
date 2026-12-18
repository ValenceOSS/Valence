import { useId } from 'react';
import type { ListRowProps } from '@ValenceLabs/core/components/List/List.types';
import { cn } from '@ValenceLabs/core/functions/cn';
import { listDescriptionStyles } from '@ValenceLabs/core/components/ListRow/listDescriptionStyles';
import { listRowStyles } from '@ValenceLabs/core/components/ListRow/listRowStyles';
import { listTitleStyles } from '@ValenceLabs/core/components/ListRow/listTitleStyles';
import { listWordsStyles } from '@ValenceLabs/core/components/ListRow/listWordsStyles';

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
    <div className={cn(listRowStyles(), className)} data-marked={marked ? '' : undefined}>
      {Icon === undefined ? null : <Icon aria-hidden="true" />}
      <div className={listWordsStyles()}>
        <p id={named} className={listTitleStyles()}>
          {title}
        </p>
        {description === undefined ? null : (
          <p className={listDescriptionStyles()}>{description}</p>
        )}
      </div>
      {children === undefined ? null : (
        <div
          className="v-list-control flex min-w-0 flex-[0_1_auto] items-center justify-end gap-2 [@container(max-width:520px)]:has-[:not(.v-switch,.v-switch_*)]:flex-[1_1_100%] [@container(max-width:520px)]:has-[:not(.v-switch,.v-switch_*)]:justify-stretch [@container(max-width:520px)]:has-[:not(.v-switch,.v-switch_*)]:*:flex-1!"
          role="group"
          aria-labelledby={named}
        >
          {children}
        </div>
      )}
    </div>
  );
};
ListRow.displayName = 'ListRow';

export { ListRow };
