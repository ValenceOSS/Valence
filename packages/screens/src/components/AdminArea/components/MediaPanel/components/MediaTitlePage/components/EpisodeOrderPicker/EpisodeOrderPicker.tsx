import { useState } from 'react';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertDialog } from '@ValenceLabs/core/components/AlertDialog/AlertDialog';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { chooseEpisodeOrder } from '@ValenceClient/admin/chooseEpisodeOrder';
import { fetchEpisodeOrders } from '@ValenceClient/admin/fetchEpisodeOrders';
import type { EpisodeOrderPickerProps } from './EpisodeOrderPicker.types';
import { say } from '@ValenceI18n/say';

const OWN = 'tmdb';

/**
 * Chooses which of TMDB's orders a show's episodes are numbered in, such as its DVD order or
 * absolute numbering, asking first since every episode is read again by it. Shows nothing for a
 * show TMDB has only its own order for.
 *
 * @param mediaId - Any file of the show.
 * @param onChanged - Told the job reading the episodes again.
 */
const EpisodeOrderPicker = ({ mediaId, onChanged }: EpisodeOrderPickerProps) => {
  const cache = useQueryClient();
  const [asking, setAsking] = useState<{ id: string; name: string } | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const orders = useQuery({
    queryKey: ['episode-orders', mediaId],
    queryFn: () => fetchEpisodeOrders(mediaId),
    staleTime: 60_000,
  });

  if (orders.data === undefined || orders.data.orders.length === 0) {
    return null;
  }

  const options = [
    { id: OWN, label: say('screens.adminArea.episodeOrderPicker.tmdbsOwnOrder') },
    ...orders.data.orders.map((order) => ({ id: order.id, label: order.name })),
  ];

  const apply = async (order: string | null) => {
    setIsBusy(true);

    const answer = await chooseEpisodeOrder(mediaId, order);

    setIsBusy(false);
    setAsking(null);

    if (answer.kind === 'refused') {
      failed(answer.reason);

      return;
    }

    await cache.invalidateQueries({ queryKey: ['episode-orders', mediaId] });
    onChanged(answer.jobId);
  };

  return (
    <Card title={say('screens.adminArea.episodeOrderPicker.episodeOrder')}>
      <div className="flex flex-col gap-2">
        <p className="font-body text-xs text-muted">
          {say('screens.adminArea.episodeOrderPicker.whichOrderTheFilesFollow')}
        </p>
        <Field
          label={say('screens.adminArea.episodeOrderPicker.episodeOrder')}
          hideLabel
          className="max-w-xs"
        >
          <Select
            size="sm"
            value={orders.data.chosen ?? OWN}
            onValueChange={(id) => {
              if (id !== null) {
                ((id) => {
                  const name = options.find((one) => one.id === id)?.label ?? id;

                  if (id !== (orders.data.chosen ?? OWN)) {
                    setAsking({ id, name });
                  }
                })(id);
              }
            }}
          >
            {options.map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {option.label}
              </SelectItem>
            ))}
          </Select>
        </Field>
      </div>
      <AlertDialog
        title={say('screens.adminArea.episodeOrderPicker.numberByName', {
          order: asking?.name ?? '',
        })}
        detail={say('screens.adminArea.episodeOrderPicker.everyEpisodeIsReadAgain')}
        confirmLabel={say('screens.adminArea.episodeOrderPicker.useThisOrder')}
        busy={isBusy}
        open={asking !== null}
        onOpenChange={(open) => {
          if (!open) {
            setAsking(null);
          }
        }}
        onConfirm={() => {
          if (asking !== null) {
            void apply(asking.id === OWN ? null : asking.id);
          }
        }}
      />
    </Card>
  );
};

EpisodeOrderPicker.displayName = 'EpisodeOrderPicker';

export { EpisodeOrderPicker };
