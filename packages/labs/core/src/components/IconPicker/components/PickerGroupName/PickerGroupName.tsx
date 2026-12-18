import type { EmojiPickerListCategoryHeaderProps } from 'frimousse';

/** The name of a group of icons or emoji, held at the top of the grid while its group scrolls past. */
const PickerGroupName = ({ category, ...rest }: EmojiPickerListCategoryHeaderProps) => (
  <div
    {...rest}
    className="m-0 flex h-7 items-end bg-(--color-raised) [padding:0_4px_4px] text-[length:var(--text-xs)] font-medium text-muted"
  >
    {category.label}
  </div>
);
PickerGroupName.displayName = 'PickerGroupName';

export { PickerGroupName };
