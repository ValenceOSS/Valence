import { ArrowDown, ArrowUp, Info } from '@keyline-icons/react';
import { say } from '@ValenceI18n/say';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { CardStat } from '@ValenceLabs/graphs/components/CardStat/CardStat';
import type { AdminScreenProps } from '@ValenceLabs/screens/admin/AdminScreen.types';
import './admin.css';

const ReadingCards = ({ readings }: Pick<AdminScreenProps, 'readings'>) => {
  const { processor, memory, graphics, storage, network } = readings;
  return (
    <div className="sa-readings">
      <Card
        title={say('screens.adminArea.processor')}
        actions={
          <Button
            variant="ghost"
            size="xs"
            icon={Info}
            label={say('labsScreens.admin.aboutProcessor')}
          />
        }
      >
        <CardStat
          value={processor.value}
          trend={processor.trend}
          trendMax={100}
          trendLabel={say('screens.adminArea.overviewPanel.processorUseOverTheLastMinute')}
          tone="accent"
        />
      </Card>
      <Card
        title={say('screens.adminArea.memory')}
        actions={
          <Button
            variant="ghost"
            size="xs"
            icon={Info}
            label={say('labsScreens.admin.aboutMemory')}
          />
        }
      >
        <CardStat
          value={memory.value}
          trend={memory.trend}
          trendMax={60}
          trendLabel={say('labsScreens.admin.memoryOverTheLastMinute')}
          tone="success"
        />
      </Card>
      <Card
        title={say('screens.adminArea.graphics')}
        actions={
          <Button
            variant="ghost"
            size="xs"
            icon={Info}
            label={say('labsScreens.admin.aboutGraphics')}
          />
        }
      >
        <CardStat
          value={graphics.value}
          trend={graphics.trend}
          trendMax={100}
          trendLabel={say('labsScreens.admin.graphicsOverTheLastMinute')}
          tone="warning"
        />
      </Card>
      <Card
        title={say('screens.adminArea.storage')}
        actions={
          <Button
            variant="ghost"
            size="xs"
            icon={Info}
            label={say('labsScreens.admin.aboutStorage')}
          />
        }
      >
        <CardStat
          value={storage.value}
          trend={storage.trend}
          trendLabel={say('labsScreens.admin.diskReadsOverTheLastMinute')}
          tone="quiet"
        />
      </Card>
      <Card
        title={say('common.network')}
        actions={
          <Button
            variant="ghost"
            size="xs"
            icon={Info}
            label={say('labsScreens.admin.aboutNetwork')}
          />
        }
      >
        <CardStat
          value={
            <>
              <span className="ad-flow">
                <ArrowDown aria-hidden="true" />
                {network.value}
              </span>
              <span className="ad-flow">
                <ArrowUp aria-hidden="true" />
                {network.up}
              </span>
            </>
          }
          detail={say('screens.adminArea.networkFigure.streamingAt', { speed: network.streaming })}
          trend={network.trend}
          trendLabel={say('labsScreens.admin.networkOverTheLastMinute')}
          tone="info"
        />
      </Card>
    </div>
  );
};
ReadingCards.displayName = 'ReadingCards';

export { ReadingCards };
