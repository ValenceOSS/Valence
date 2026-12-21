import { useEffect, useRef, useState } from 'react';
import type { SwitchProps } from '@ValenceLabs/core/components/Switch/Switch.types';
import { cn } from '@ValenceLabs/core/functions/cn';
import '@ValenceLabs/core/components/Switch/switch.css';
import { switchKnobStyles } from '@ValenceLabs/core/components/Switch/switchKnobStyles';
import { switchStyles } from '@ValenceLabs/core/components/Switch/switchStyles';
import { switchTrackStyles } from '@ValenceLabs/core/components/Switch/switchTrackStyles';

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
    <span
      className={cn(switchStyles({ size, tone, described: false }), 'v-switch-mark')}
      data-size={size}
      data-tone={tone}
      aria-hidden="true"
    >
      <span className={switchTrackStyles({ first: false, described: false })} data-checked={on}>
        <span
          className={switchKnobStyles()}
          data-checked={on}
          data-moved={moves === 0 ? undefined : moves % 2 === 0 ? 'b' : 'a'}
        />
      </span>
    </span>
  );
};
SwitchMark.displayName = 'SwitchMark';

export { SwitchMark };
