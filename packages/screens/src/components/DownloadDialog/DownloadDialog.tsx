import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { worked } from '@ValenceLabs/core/components/Toast/worked';
import { judgeFreeSpace } from '@ValenceCore/functions/judgeFreeSpace';
import {
  askForDownload,
  askForSeries,
  fetchDownloadOffer,
  fetchSeriesDownloadOffer,
} from '@ValenceClient/downloads/fetchDownloads';
import { downloadQueries } from '@ValenceClient/query/downloadQueries';
import { detectFromBrowser } from '@ValenceClient/playback/detectFromBrowser';
import { DownloadOptions } from '@ValenceScreens/components/DownloadDialog/components/DownloadOptions/DownloadOptions';
import { readFreeSpace } from '@ValenceScreens/downloads/readFreeSpace';
import type { DownloadQuality } from '@ValenceContracts/schemas/Download';
import type { DownloadDialogProps } from './DownloadDialog.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * Chooses what to download, and says what each choice costs before anybody commits to it.
 *
 * Every rung is shown with its size, what it looks like in words, and how it reads against the
 * original — because somebody opening this is choosing between them, not judging each on its own.
 * A number in small grey text is documentation; a comparison is what somebody acts on.
 *
 * Where the device will say how much room it has left, the sizes are read against it. "58 GB, and
 * you have 41 GB free" is the sentence that prevents the mistake; "58 GB" is the one that merely
 * records it. Anything that will not fit says so before the transfer starts rather than failing
 * part way through, and anything that would take most of what is left is called tight rather than
 * fine.
 *
 * A rung this device cannot play is offered anyway, with a word about it. Somebody may want the
 * original to keep or to watch elsewhere, and that is theirs to decide knowingly rather than to be
 * quietly decided for them.
 *
 * Where a whole programme is being asked for, the figures are what the season costs rather than
 * what one episode does. Nobody downloads one episode of a series, and "roughly 6 GB for thirteen"
 * is the number that decides it — "460 MB" is not, however accurate it is about the first one.
 *
 * @param media - What is being downloaded, or nothing while the dialog is shut.
 * @param series - The programme being downloaded, whole or the episodes of it chosen, where it is
 *   one.
 * @param onClose - Told it was dismissed.
 */
const DownloadDialog = ({ media, series = null, onClose }: DownloadDialogProps) => {
  const cache = useQueryClient();
  const [chosen, setChosen] = useState<DownloadQuality | null>(null);
  const [freeBytes, setFreeBytes] = useState<number | null>(null);
  const [isAsking, setIsAsking] = useState(false);

  useEffect(() => {
    if (media === null) {
      return;
    }

    let abandoned = false;

    void readFreeSpace().then((found) => {
      if (!abandoned) {
        setFreeBytes(found);
      }
    });

    return () => {
      abandoned = true;
    };
  }, [media]);

  const isOpen = media !== null || series !== null;

  const asked = useQuery({
    queryKey: ['downloads', 'offer', series?.id ?? media?.id ?? '', series?.mediaIds ?? null],
    queryFn: () =>
      series === null
        ? fetchDownloadOffer(
            media?.id ?? '',
            detectFromBrowser(window, document.createElement('video')),
          )
        : fetchSeriesDownloadOffer(
            series.id,
            detectFromBrowser(window, document.createElement('video')),
            series.mediaIds,
          ),
    enabled: isOpen,
  });

  const offer = asked.data ?? null;
  const episodes = offer?.episodes ?? series?.episodes ?? 1;
  const options = offer?.options ?? [];
  const picked =
    options.find((one) => one.quality === chosen) ??
    options.find((one) => !one.isAboveLimit) ??
    null;
  const verdict = judgeFreeSpace({ bytes: picked?.bytes ?? null, freeBytes });

  return (
    <Dialog
      label={say('common.downloadTitle', { title: series?.title ?? media?.title ?? '' })}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader closeLabel={say('common.close')}>
        <DialogTitle>{say('common.download')}</DialogTitle>
        <DialogSubtitle>
          {series === null
            ? (media?.title ?? '')
            : sayCount('common.titleCountEpisodes', episodes, {
                title: series.title,
              })}
        </DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        {asked.isPending ? (
          <Spinner
            center="area"
            label={say('screens.downloadDialog.workingOutWhatThisWouldCost')}
          />
        ) : options.length === 0 ? (
          <p className="py-8 text-sm text-muted">
            {say('screens.downloadDialog.nothingCanBePreparedForThis')}
          </p>
        ) : (
          <DownloadOptions
            options={options}
            chosen={chosen}
            onChoose={setChosen}
            isOfASeries={series !== null}
            freeBytes={freeBytes}
          />
        )}
      </DialogContent>

      <DialogFooter
        dismiss={{ label: say('common.cancel'), onChoose: onClose }}
        confirm={{
          label:
            series === null
              ? say('screens.downloadDialog.prepareIt')
              : sayCount('screens.downloadDialog.queueCountEpisodes', episodes),
          loading: isAsking,
          disabled: picked === null || verdict === 'willNotFit',
          onChoose: () => {
            if (picked === null || (media === null && series === null)) {
              return;
            }

            setIsAsking(true);

            void (
              series === null
                ? askForDownload(media?.id ?? '', picked.quality).then(
                    (started) => started !== null,
                  )
                : askForSeries(series.id, picked.quality, [], series.mediaIds).then(
                    (queued) => queued.length > 0,
                  )
            )
              .then(async (started) => {
                if (!started) {
                  failed(say('screens.downloadDialog.thatCouldNotBeStarted'));

                  return;
                }

                await cache.invalidateQueries({ queryKey: downloadQueries.key });
                worked(say('common.theServerIsPreparingIt'), {
                  description: say('screens.downloadDialog.valenceCanBeClosedInThe'),
                });
                onClose();
              })
              .catch(() => {
                failed(say('screens.downloadDialog.thatCouldNotBeStarted'));
              })
              .finally(() => {
                setIsAsking(false);
              });
          },
        }}
      />
    </Dialog>
  );
};

DownloadDialog.displayName = 'DownloadDialog';

export { DownloadDialog };
