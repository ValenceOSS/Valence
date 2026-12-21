import { RefreshCw } from '@keyline-icons/react';
import { formatBytes } from '@ValenceCore/functions/formatBytes';
import { say } from '@ValenceI18n/say';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { ShareBar } from '@ValenceLabs/core/components/ShareBar/ShareBar';
import type { AdminScreenProps } from '@ValenceLabs/screens/admin/AdminScreen.types';
import './admin.css';

const DiskCard = ({ disk }: Pick<AdminScreenProps, 'disk'>) => {
  const { films, shows, music, valence } = disk.parts;
  const free = disk.total - films - shows - music - valence;
  return (
    <Card
      title={say('screens.adminArea.overviewPanel.diskUsage')}
      actions={
        <>
          <Button variant="ghost" size="xs" icon={RefreshCw}>
            {say('screens.adminArea.overviewPanel.diskUsageCard.rescan')}
          </Button>
          <Button variant="secondary" size="xs">
            {say('common.manage')}
          </Button>
        </>
      }
    >
      <div className="sa-disk">
        <ShareBar
          label={say('phone.theVideoRemote.aRemoteChoice.labelValue', {
            label: disk.path,
            value: formatBytes(disk.total),
          })}
          total={disk.total}
          format={(amount) => formatBytes(amount)}
          headline={{
            value: formatBytes(free),
            caption: say('screens.adminArea.overviewPanel.diskUsageCard.freeOfTheDrive', {
              total: formatBytes(disk.total),
            }),
          }}
          parts={[
            { label: say('common.films'), amount: films },
            { label: say('common.shows'), amount: shows },
            { label: say('common.music'), amount: music },
            { label: say('common.valence'), amount: valence },
          ]}
        />
      </div>
    </Card>
  );
};
DiskCard.displayName = 'DiskCard';

export { DiskCard };
