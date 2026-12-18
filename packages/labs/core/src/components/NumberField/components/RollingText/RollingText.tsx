import { useState } from 'react';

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
    <span className="v-roll" data-way={way} aria-hidden="true">
      {chars.map((ch, at) => (
        <span
          key={`${chars.length - at}:${ch}`}
          className="v-roll-char"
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
