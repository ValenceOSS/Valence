import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { TitleForm } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleDetails/components/TitleForm/TitleForm";
import type { TitleDetailsProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleDetails/TitleDetails.types";
import { t } from "@ValenceI18n/t";

/**
 * A title's Details tab: reads the title's metadata, saying so while it does and why where it
 * cannot, then lays it out as one form whose fields save as they change.
 *
 * @param mediaId - A file of the title.
 * @param scope - The film or programme, the file's season, or the file's episode.
 * @param onShowHistory - Opens the title's history.
 * @param onFixMatch - Opens the dialog that fixes what the title is matched to, where it can be.
 * @param after - A section of the title's own to follow the metadata, such as its collections.
 */
const TitleDetails = ({ mediaId, scope, onShowHistory, onFixMatch, after }: TitleDetailsProps) => {
  const metadata = useQuery(adminQueries.titleMetadata(mediaId, scope));
  if (metadata.isPending) {
    return <Spinner center="area" size="sm" label={t("common.loading")} />;
  }

  if (metadata.isError) {
    return (
      <ErrorState
        tryAgainLabel={t("common.tryAgain")}
        size="compact"
        title={t("screens.adminArea.titleDetails.theDetailsCouldNotBeRead")}
        {...(metadata.error.message ? { detail: metadata.error.message } : {})}
        onTryAgain={() => {
          void metadata.refetch();
        }}
        tryingAgain={metadata.isFetching}
      />
    );
  }

  return (
    <TitleForm
      metadata={metadata.data}
      mediaId={mediaId}
      scope={scope}
      {...(onShowHistory === undefined ? {} : { onShowHistory })}
      {...(onFixMatch === undefined ? {} : { onFixMatch })}
      {...(after === undefined ? {} : { after })}
    />
  );
};

TitleDetails.displayName = "TitleDetails";

export { TitleDetails };
