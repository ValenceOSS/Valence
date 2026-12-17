import { useEffect, useRef, useState } from 'react';
import type { SwitchProps } from '@ValenceLabs/core/components/Switch/Switch.types';
import '@ValenceLabs/core/components/Switch/switch.css';

type SwitchMarkProps = {
  checked: boolean;
  size?: SwitchProps['size'] | undefined;
  tone?: SwitchProps['tone'] | undefined;
};

/** Switch's track and knob drawn as a picture of a switch, for a control that is itself the switch, such as a menu item, so it can't hold a second one. */
const SwitchMark = ({ checked, size = 'xs', tone = 'page' }: SwitchMarkProps) => {
  const [moves, setMoves] = useState(0);
  const was = useRef(checked);
  useEffect(() => {
    if (was.current === checked) return;
    was.current = checked;
    setMoves((m) => m + 1);
  }, [checked]);
  const on = checked ? '' : undefined;
  return (
    <span className="v-switch v-switch-mark" data-size={size} data-tone={tone} aria-hidden="true">
      <span className="v-switch-track" data-checked={on}>
        <span
          className="v-switch-knob"
          data-checked={on}
          data-moved={moves === 0 ? undefined : moves % 2 === 0 ? 'b' : 'a'}
        />
      </span>
    </span>
  );
};
SwitchMark.displayName = 'SwitchMark';

export { SwitchMark };
