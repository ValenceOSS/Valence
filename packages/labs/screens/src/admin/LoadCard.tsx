import { useState } from 'react';
import { say } from '@ValenceI18n/say';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { CardSparkline } from '@ValenceLabs/graphs/components/CardSparkline/CardSparkline';
import type { AdminScreenProps } from '@ValenceLabs/screens/admin/AdminScreen.types';
import './admin.css';

const LoadCard = ({ load }: Pick<AdminScreenProps, 'load'>) => {
  const [range, setRange] = useState<string | null>('week');
  return (
    <Card
      title={say('screens.adminArea.overviewPanel.serverLoad')}
      actions={
        <Select
          size="sm"
          value={range}
          onValueChange={setRange}
          aria-label={say('tv.player.streamStats.range')}
        >
          <SelectItem value="hour">{say('client.admin.logRanges.lastHour')}</SelectItem>
          <SelectItem value="day">{say('client.admin.logRanges.last24Hours')}</SelectItem>
          <SelectItem value="week">{say('client.admin.logRanges.last7Days')}</SelectItem>
        </Select>
      }
    >
      <div className="ad-load">
        <div className="ad-facts">
          <span>
            <b>{load.average}</b>
            {say('screens.adminArea.overviewPanel.loadFigures.average')}
          </span>
          <span>
            <b>{load.peak}</b>
            {say('labsScreens.admin.peakAt', { when: load.peakAt })}
          </span>
          <span>
            <b>{load.streams}</b>
            {say('labsScreens.admin.mostStreamsAtOnce')}
          </span>
          <span>
            <b>{load.watched}</b>
            {say('common.watched')}
          </span>
        </div>
        <CardSparkline
          label={say('labsScreens.admin.serverLoadOverTime')}
          points={load.trend}
          size="lg"
          tone="accent"
        />
      </div>
    </Card>
  );
};
LoadCard.displayName = 'LoadCard';

export { LoadCard };
