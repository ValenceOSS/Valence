import { CardSparkline } from '@ValenceLabs/graphs/components/CardSparkline/CardSparkline';
import type { CardStatProps } from './CardStat.types';
import '@ValenceLabs/core/components/Card/card.css';

/** One reading told big on a card, with a line under it and, when it has a history, a sparkline of how it has moved. */
const CardStat = ({
  value,
  detail,
  trend,
  trendLabel = 'Recent readings',
  trendMax,
  tone = 'accent',
  className,
}: CardStatProps) => (
  <div className={['v-card-stat', className].filter(Boolean).join(' ')}>
    <div className="v-card-stat-figures">
      <div className="v-card-stat-value">{value}</div>
      {detail === undefined ? null : <div className="v-card-stat-detail">{detail}</div>}
    </div>
    {trend === undefined ? null : (
      <CardSparkline label={trendLabel} points={trend} max={trendMax} tone={tone} />
    )}
  </div>
);
CardStat.displayName = 'CardStat';

export { CardStat };
