import { KBPS_IN_A_MBPS } from "@ValenceCore/tokens/KBPS_IN_A_MBPS";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CouldNotRead } from "@ValenceUI/CouldNotRead";
import { Spinner } from "@ValenceUI/Spinner";
import { accountStreamLimit } from "@ValenceClient/admin/accountStreamLimit";
import { saveAccountStreamLimit } from "@ValenceClient/admin/saveAccountStreamLimit";
import { StreamLimitEditor } from "@ValenceScreens/components/AdminArea/components/StreamLimitEditor/StreamLimitEditor";
import type { AccountStreamLimitsProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountStreamLimits/AccountStreamLimits.types";
import { t } from "@ValenceI18n/t";

/**
 * The highest bitrate an account may stream at and how many streams it may have at once, as setting
 * rows kept the moment they change once it has been read, with where its roles hold it to less than its own limit, and by
 * how much, beneath them.
 *
 * @param accountId - The account.
 */
const AccountStreamLimits = ({ accountId }: AccountStreamLimitsProps) => {
  const cache = useQueryClient();
  const key = ["admin", "streamLimit", accountId];
  const held = useQuery({ queryKey: key, queryFn: () => accountStreamLimit(accountId) });

  if (held.isError) {
    return (
      <CouldNotRead
        said={t("screens.adminArea.accountStreamLimits.couldNotRead")}
        isTryingAgain={held.isFetching}
        onTryAgain={() => {
          void held.refetch();
        }}
      />
    );
  }

  if (held.data === undefined) {
    return <Spinner isCentered label={t("common.loading")} size="sm" />;
  }

  const { own, effective } = held.data;

  const heldTo = [
    effective.maxBitrateKbps === null || effective.maxBitrateKbps === own.maxBitrateKbps
      ? null
      : t("screens.adminArea.accountStreamLimits.rolesHoldTheBitrate", {
          mbps: (effective.maxBitrateKbps / KBPS_IN_A_MBPS).toString(),
        }),
    effective.maxStreams === null || effective.maxStreams === own.maxStreams
      ? null
      : t("screens.adminArea.accountStreamLimits.rolesHoldTheStreams", {
          count: effective.maxStreams.toString(),
        }),
  ].filter((note) => note !== null);

  return (
    <div className="flex w-full flex-col gap-3">
      <StreamLimitEditor
        own={own}
        onSave={async (limit) => {
          const saved = await saveAccountStreamLimit(accountId, limit);

          if (saved !== null) {
            cache.setQueryData(key, saved);
          }

          return saved !== null;
        }}
      />

      {heldTo.map((note) => (
        <p key={note} className="px-1 text-xs text-text-muted">
          {note}
        </p>
      ))}
    </div>
  );
};

AccountStreamLimits.displayName = "AccountStreamLimits";

export { AccountStreamLimits };
