import { useState } from 'react';
import { rollStyles } from '@ValenceLabs/core/components/NumberField/rollStyles';

/** Text whose changed characters roll in, up when the number grew and down when it shrank, with any letters set quieter than the digits. */
const RollingText = ({ text, value }: { text: string; value: number }) => {
  const [seen, setSeen] = useState(value);
  const [way, setWay] = useState<'none' | 'up' | 'down'>('none');
  if (value !== seen) {
    setSeen(value);
    setWay(value > seen ? 'up' : 'down');
  }
  const chars = [...text];
  return (
    <span className={rollStyles()} data-way={way} aria-hidden="true">
      {chars.map((ch, at) => (
        <span
          key={`${chars.length - at}:${ch}`}
          className="inline-block data-unit:ms-px data-unit:font-medium data-unit:text-muted [.v-roll[data-way=down]_&]:animate-[v-roll-down_0.22s_var(--ease-out)] [.v-roll[data-way=up]_&]:animate-[v-roll-up_0.22s_var(--ease-out)] motion-reduce:[.v-roll_&]:animate-none"
          data-unit={/[^\d\s.,:]/.test(ch) || undefined}
        >
          {ch === ' ' ? ' ' : ch}
        </span>
      ))}
    </span>
  );
};
RollingText.displayName = 'RollingText';

export { RollingText };
