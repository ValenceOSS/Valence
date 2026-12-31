import { useRef, useState } from "react";
import { notify } from "@ValenceUI/notify";
import { StreamLimitCard } from "@ValenceScreens/components/AdminArea/components/StreamLimitCard/StreamLimitCard";
import { readTypedStreamLimit } from "@ValenceScreens/admin/readTypedStreamLimit";
import { typedStreamLimitOf } from "@ValenceScreens/admin/typedStreamLimitOf";
import type { TypedStreamLimit } from "@ValenceScreens/components/AdminArea/components/StreamLimitCard/StreamLimitCard.types";
import type { StreamLimitEditorProps } from "@ValenceScreens/components/AdminArea/components/StreamLimitEditor/StreamLimitEditor.types";
import type { StreamLimit } from "@ValenceContracts/schemas/StreamLimit";
import { t } from "@ValenceI18n/t";

/**
 * How much something may stream — its highest quality, bitrate and streams at once. Each change is kept the
 * moment it is made, showing while it is sent and going back where it could not be kept. Changes go
 * one at a time, a change made while one is on its way waiting for it, so the last made is the last
 * kept.
 *
 * @param own - The limit as it is saved.
 * @param onSave - Told the limit to save, answering whether it was.
 */
const StreamLimitEditor = ({ own, onSave }: StreamLimitEditorProps) => {
  const [typed, setTyped] = useState<TypedStreamLimit | null>(null);
  const isSending = useRef(false);
  const waiting = useRef<StreamLimit | null>(null);
  const shown = typed ?? typedStreamLimitOf(own);

  const keep = async (next: TypedStreamLimit) => {
    const { maxBitrateKbps, maxStreams, maxQuality, limitsDownloads } = readTypedStreamLimit(next);

    if (maxBitrateKbps === undefined || maxStreams === undefined) {
      return;
    }

    setTyped(next);
    waiting.current = { maxBitrateKbps, maxStreams, maxQuality, limitsDownloads };

    if (isSending.current) {
      return;
    }

    isSending.current = true;

    while (waiting.current !== null) {
      const sending = waiting.current;

      waiting.current = null;

      if (!(await onSave(sending))) {
        notify.failed(t("screens.adminArea.accountStreamLimits.couldNotSave"));
      }
    }

    isSending.current = false;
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

StreamLimitEditor.displayName = "StreamLimitEditor";

export { StreamLimitEditor };
