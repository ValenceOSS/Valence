import { CheckboxTick } from '@ValenceLabs/core/components/Checkbox/components/CheckboxTick/CheckboxTick';
import type { CheckboxProps } from '@ValenceLabs/core/components/Checkbox/Checkbox.types';
import '@ValenceLabs/core/components/Checkbox/checkbox.css';
import { checkBoxStyles } from '@ValenceLabs/core/components/Checkbox/checkBoxStyles';
import { checkStyles } from '@ValenceLabs/core/components/Checkbox/checkStyles';

type CheckboxMarkProps = {
  checked: boolean;
  size?: CheckboxProps['size'] | undefined;
  shape?: 'box' | 'round' | undefined;
};

/** Checkbox's box and tick drawn as a picture of a checkbox, for something that is itself the control, such as a step in a checklist, so it can't hold a second one. */
const CheckboxMark = ({ checked, size = 'md', shape = 'box' }: CheckboxMarkProps) => {
  const on = checked ? '' : undefined;
  return (
    <span
      className={checkStyles({ size, look: 'plain', described: false, mark: true })}
      data-size={size}
      data-shape={shape}
      aria-hidden="true"
    >
      <span className={checkBoxStyles({ shape, described: false })} data-checked={on}>
        <span
          className="group/ind grid size-full [&_svg]:size-full [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round] [&_svg]:[stroke-width:2.2]"
          data-checked={on}
        >
          <CheckboxTick />
        </span>
      </span>
    </span>
  );
};
CheckboxMark.displayName = 'CheckboxMark';

export { CheckboxMark };
