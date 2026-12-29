import { Cloud as EmptyCloudIcon } from '@keyline-icons/react/fill';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { useState } from 'react';
import { AlertDialog } from '@ValenceLabs/core/components/AlertDialog/AlertDialog';
import { Alert } from '@ValenceLabs/core/components/Alert/Alert';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus as PlusIcon } from '@keyline-icons/react';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { BucketDialog } from '@ValenceScreens/components/AdminArea/components/StoragePanel/components/BucketDialog/BucketDialog';
import { bucketQueries } from '@ValenceClient/query/bucketQueries';
import { removeBucket } from '@ValenceClient/admin/fetchBuckets';
import type { Bucket, BucketState } from '@ValenceContracts/schemas/Bucket';
import type { BadgeTone } from '@ValenceLabs/core/components/Badge/Badge.types';
import { say } from '@ValenceI18n/say';

const STATES: Record<BucketState['state'], { label: string; tone: BadgeTone }> = {
  mounted: { label: say('screens.adminArea.storagePanel.mounted'), tone: 'success' },
  mounting: { label: say('screens.adminArea.storagePanel.mounting'), tone: 'working' },
  failed: { label: say('screens.adminArea.storagePanel.notMounted'), tone: 'error' },
  unavailable: { label: say('screens.adminArea.storagePanel.cannotMountHere'), tone: 'warning' },
};

/**
 * The S3-compatible buckets libraries can read from — Amazon S3, Cloudflare R2, Backblaze B2,
 * MinIO and the rest — each mounted as a folder of its own, with how its mount is doing and why it
 * failed where it did. A library is then pointed at the bucket's folder like any other, and
 * scanning, playing, downloading and requests work on it unchanged.
 */
const StoragePanel = () => {
  const cache = useQueryClient();
  const asked = useQuery(bucketQueries.all());
  const [editing, setEditing] = useState<Bucket | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [removing, setRemoving] = useState<Bucket | null>(null);
  const title = say('screens.adminArea.storagePanel.buckets');

  const refresh = () => {
    void cache.invalidateQueries({ queryKey: bucketQueries.key });
  };

  const remove = async (bucket: Bucket) => {
    const refused = await removeBucket(bucket.id);

    if (refused !== null) {
      failed(refused.message);

      return;
    }

    refresh();
  };

  return (
    <Card
      title={title}
      actions={
        <Button
          variant="secondary"
          size="sm"
          disabled={asked.data?.canMount === false}
          onClick={() => {
            setEditing(null);
            setIsOpen(true);
          }}
          icon={PlusIcon}
        >
          {say('screens.adminArea.bucketDialog.addABucket')}
        </Button>
      }
    >
      <AlertDialog
        open={removing !== null}
        destructive
        title={say('screens.adminArea.storagePanel.removeThisBucket')}
        detail={say('screens.adminArea.storagePanel.removeThisBucketDetail')}
        confirmLabel={say('common.forget')}
        onOpenChange={(open) => {
          if (!open) {
            setRemoving(null);
          }
        }}
        onConfirm={() => {
          if (removing !== null) {
            void remove(removing);
          }

          setRemoving(null);
        }}
      />

      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">{say('screens.adminArea.storagePanel.mountsBuckets')}</p>

        {asked.isError ? (
          <ErrorState
            tryAgainLabel={say('common.tryAgain')}
            size="compact"
            title={say('screens.adminArea.storagePanel.theBucketsCouldNotBeRead')}
            tryingAgain={asked.isFetching}
            onTryAgain={() => {
              void asked.refetch();
            }}
          />
        ) : asked.isPending ? (
          <Spinner
            center="area"
            size="sm"
            label={say('screens.adminArea.storagePanel.readingTheBuckets')}
          />
        ) : (
          <>
            {asked.data.canMount ? null : (
              <Alert
                tone="warning"
                title={say('screens.adminArea.storagePanel.bucketsCannotBeMountedHere')}
              >
                {say('screens.adminArea.storagePanel.installRcloneAndFuse')}
              </Alert>
            )}

            {asked.data.buckets.length === 0 ? (
              <EmptyState
                icon={EmptyCloudIcon}
                title={say('screens.adminArea.storagePanel.noBucketsYet')}
                size="compact"
              />
            ) : (
              <ul className="flex flex-col gap-2">
                {asked.data.buckets.map((bucket) => (
                  <li
                    key={bucket.id}
                    className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface p-4"
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate font-medium text-text">{bucket.name}</span>
                      <span className="truncate font-mono text-xs text-muted">{bucket.path}</span>
                      {bucket.status.state === 'failed' ? (
                        <span className="text-xs text-error">{bucket.status.reason}</span>
                      ) : null}
                    </span>

                    <Badge size="sm" tone={STATES[bucket.status.state].tone}>
                      {STATES[bucket.status.state].label}
                    </Badge>

                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={say('common.changeName', { name: bucket.name })}
                      onClick={() => {
                        setEditing(bucket);
                        setIsOpen(true);
                      }}
                    >
                      {say('common.edit')}
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={say('common.forgetName', { name: bucket.name })}
                      onClick={() => {
                        setRemoving(bucket);
                      }}
                    >
                      {say('common.forget')}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      <BucketDialog
        isOpen={isOpen}
        bucket={editing}
        onClose={() => {
          setIsOpen(false);
        }}
        onSaved={refresh}
      />
    </Card>
  );
};

StoragePanel.displayName = 'StoragePanel';

export { StoragePanel };
