import { CheckboxTick } from '@ValenceLabs/core/components/Checkbox/components/CheckboxTick/CheckboxTick';
import type { CheckboxProps } from '@ValenceLabs/core/components/Checkbox/Checkbox.types';
import '@ValenceLabs/core/components/Checkbox/checkbox.css';

type CheckboxMarkProps = {
  checked: boolean;
  size?: CheckboxProps['size'] | undefined;
  shape?: 'box' | 'round' | undefined;
};

/** Checkbox's box and tick drawn as a picture of a checkbox, for something that is itself the control, such as a step in a checklist, so it can't hold a second one. */
const CheckboxMark = ({ checked, size = 'md', shape = 'box' }: CheckboxMarkProps) => {
  const on = checked ? '' : undefined;
  return (
    <span className="v-check v-check-mark" data-size={size} data-shape={shape} aria-hidden="true">
      <span className="v-check-box" data-checked={on}>
        <span className="v-check-ind" data-checked={on}>
          <CheckboxTick />
        </span>
      </span>
    </span>
  );
};
CheckboxMark.displayName = 'CheckboxMark';

export { CheckboxMark };
