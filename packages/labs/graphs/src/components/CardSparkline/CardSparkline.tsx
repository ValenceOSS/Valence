import { Sparkline } from '@ValenceLabs/graphs/components/Sparkline/Sparkline';
import type { CardSparklineProps } from './CardSparkline.types';
import '@ValenceLabs/core/components/Card/card.css';

/** A small line of how a reading has moved lately, filled softly beneath, for a stat on a card; a Sparkline sized for one. */
const CardSparkline = ({
  label,
  points,
  max,
  tone = 'accent',
  size = 'sm',
  className,
}: CardSparklineProps) => (
  <Sparkline
    label={label}
    points={points}
    max={max}
    tone={tone}
    className={['v-card-spark', size === 'lg' ? 'v-card-spark-lg' : '', className]
      .filter(Boolean)
      .join(' ')}
  />
);
CardSparkline.displayName = 'CardSparkline';

export { CardSparkline };
