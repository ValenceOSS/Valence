import { Sparkline } from '../Chart/Sparkline';
import type { CardSparklineProps } from './Card.types';
import './card.css';

/** A small line of how a reading has moved lately, filled softly beneath, for a stat on a card; a Sparkline sized for one. */
const CardSparkline = ({ label, points, max, tone = 'accent', size = 'sm', className }: CardSparklineProps) => (
  <Sparkline label={label} points={points} max={max} tone={tone} className={['v-card-spark', size === 'lg' ? 'v-card-spark-lg' : '', className].filter(Boolean).join(' ')} />
);
CardSparkline.displayName = 'CardSparkline';

export { CardSparkline };
