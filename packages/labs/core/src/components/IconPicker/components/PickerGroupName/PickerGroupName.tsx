import type { EmojiPickerListCategoryHeaderProps } from 'frimousse';

/** The name of a group of icons or emoji, held at the top of the grid while its group scrolls past. */
const PickerGroupName = ({ category, ...rest }: EmojiPickerListCategoryHeaderProps) => (
  <div {...rest} className="v-ip-group-name">
    {category.label}
  </div>
);
PickerGroupName.displayName = 'PickerGroupName';

export { PickerGroupName };
