import { useState } from 'react';
import { notify } from '@ValenceUI/notify';
import { StreamLimitCard } from '@ValenceScreens/components/AdminArea/components/StreamLimitCard/StreamLimitCard';
import { readTypedStreamLimit } from '@ValenceScreens/admin/readTypedStreamLimit';
import { typedStreamLimitOf } from '@ValenceScreens/admin/typedStreamLimitOf';
import type { TypedStreamLimit } from '@ValenceScreens/components/AdminArea/components/StreamLimitCard/StreamLimitCard.types';
import type { StreamLimitEditorProps } from './StreamLimitEditor.types';
import { say } from '@ValenceI18n/say';

/**
 * How much something may stream — its highest quality, bitrate and streams at once. Each change is kept the
 * moment it is made, showing while it is sent and going back where it could not be kept.
 *
 * @param own - The limit as it is saved.
 * @param onSave - Told the limit to save, answering whether it was.
 */
const StreamLimitEditor = ({ own, onSave }: StreamLimitEditorProps) => {
  const [typed, setTyped] = useState<TypedStreamLimit | null>(null);
  const shown = typed ?? typedStreamLimitOf(own);

  const keep = async (next: TypedStreamLimit) => {
    const { maxBitrateKbps, maxStreams, maxQuality, limitsDownloads } = readTypedStreamLimit(next);

    if (maxBitrateKbps === undefined || maxStreams === undefined) {
      return;
    }

    setTyped(next);

    const saved = await onSave({ maxBitrateKbps, maxStreams, maxQuality, limitsDownloads });

    if (!saved) {
      notify.failed(say('screens.adminArea.accountStreamLimits.couldNotSave'));
    }

    setTyped(null);
  };

  return (
    <StreamLimitCard
      typed={shown}
      onChange={(next) => {
        void keep(next);
      }}
    />
  );
};

StreamLimitEditor.displayName = 'StreamLimitEditor';

export { StreamLimitEditor };
