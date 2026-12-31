import { useQuery } from "@tanstack/react-query";
import { Fragment } from "react";
import { useOriginOf } from "@ValenceClient/linking/useOriginOf";
import { linkingQueries } from "@ValenceClient/query/linkingQueries";
import { AServerHeading } from "@ValenceMobile/components/AServerHeading/AServerHeading";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { t } from "@ValenceI18n/t";
import type { ALibrariesByServerProps } from "@ValenceMobile/components/ALibrariesByServer/ALibrariesByServer.types";

/**
 * Libraries in a card, each drawn by the page it is on: as they are where all are this server's,
 * and otherwise under a heading for this server and one for each linked server they come from.
 *
 * @param libraries - The libraries, in the order they are shown within a server.
 * @param rowOf - Draws one.
 */
const ALibrariesByServer = <
  Library extends { id: string; linkedServerId?: string | null | undefined },
>({
  libraries,
  rowOf,
}: ALibrariesByServerProps<Library>) => {
  const colours = useTheColours();
  const originOf = useOriginOf();
  const faces = useQuery(linkingQueries.faces());
  const here = useQuery(linkingQueries.here());
  const own = libraries.filter((library) => (library.linkedServerId ?? null) === null);
  const servers = [...new Set(libraries.flatMap((library) => library.linkedServerId ?? []))];

  if (servers.length === 0) {
    return <>{own.map(rowOf)}</>;
  }

  return (
    <>
      {own.length === 0 ? null : (
        <>
          <AServerHeading
            serverId={null}
            name={t("common.thisServer")}
            colour={here.data?.colour ?? colours.textMuted}
            pictureAt={here.data?.pictureAt ?? null}
          />
          {own.map(rowOf)}
        </>
      )}

      {servers.map((serverId) => {
        const face = faces.data?.find((one) => one.id === serverId);
        const from = libraries.filter((library) => library.linkedServerId === serverId);
        const first = from[0];

        return (
          <Fragment key={serverId}>
            <AServerHeading
              serverId={serverId}
              name={
                face?.name ??
                (first === undefined ? null : originOf(first.id)?.name) ??
                t("screens.adminArea.linkedServersPanel.linkedServer")
              }
              colour={face?.colour ?? colours.textMuted}
              pictureAt={face?.pictureAt ?? null}
            />
            {from.map(rowOf)}
          </Fragment>
        );
      })}
    </>
  );
};

ALibrariesByServer.displayName = "ALibrariesByServer";

export { ALibrariesByServer };
