import { describe, expect, it } from "vitest";
import { arrApp } from "@ValenceRequests/db/Schema";
import { aScratchDatabase } from "@ValenceRequests/db/aScratchDatabase";
import { createDatabaseDownloadClientStore } from "@ValenceRequests/downloads/createDatabaseDownloadClientStore";
import { createDatabaseSentDownloadStore } from "@ValenceRequests/downloads/createDatabaseSentDownloadStore";
import { createDatabaseMediaRequestStore } from "@ValenceRequests/mediaRequests/createDatabaseMediaRequestStore";
import { createDatabaseRequestItemStore } from "@ValenceRequests/mediaRequests/createDatabaseRequestItemStore";
import { aDownloadClient } from "@ValenceRequests/testing/aDownloadClient";
import { aMediaRequest } from "@ValenceRequests/testing/aMediaRequest";
import { aRequestItem } from "@ValenceRequests/testing/aRequestItem";
import { aSentDownload } from "@ValenceRequests/testing/aSentDownload";
import { createDatabaseFiledOrigins } from "@ValenceRequests/origins/createDatabaseFiledOrigins";

const RADARR = "5d0f7c1e-2b3a-4c5d-8e9f-0a1b2c3d4e5f";

describe("createDatabaseFiledOrigins", () => {
  it("says which client fetched a filed film, and which files in a filed album folder it filed", async () => {
    const db = await aScratchDatabase();
    const download = aSentDownload();

    await createDatabaseDownloadClientStore(db).insert(aDownloadClient());
    await createDatabaseSentDownloadStore(db).insert(download);
    await createDatabaseMediaRequestStore(db).insert(aMediaRequest());
    await createDatabaseRequestItemStore(db).insert(
      aRequestItem({
        downloadId: download.id,
        filePath: "/media/films/Dune/Dune.mkv",
        releaseName: "Dune.2021.1080p.WEB-DL.H264-GROUP",
      }),
    );

    const filed = createDatabaseFiledOrigins(db);

    expect(await filed(["/media/films/Dune/Dune.mkv", "/media/films/Heat/Heat.mkv"])).toEqual({
      "/media/films/Dune/Dune.mkv": {
        source: "download",
        via: "qBittorrent",
        release: "Dune.2021.1080p.WEB-DL.H264-GROUP",
        sentAt: download.sentAt,
      },
    });
    expect(await filed([])).toEqual({});
  });

  it("says which app a handed-off request was fetched by, for the files in its folder, but not the release, which was the folder’s", async () => {
    const db = await aScratchDatabase();

    await db.insert(arrApp).values({
      id: RADARR,
      name: "Radarr",
      kind: "radarr",
      url: "http://radarr:7878",
    });
    await createDatabaseMediaRequestStore(db).insert(
      aMediaRequest({
        handOff: {
          appId: RADARR,
          rootFolderPath: "/movies",
          qualityProfileId: 1,
          metadataProfileId: null,
          searchesOnAdd: true,
        },
      }),
    );
    await createDatabaseRequestItemStore(db).insert(
      aRequestItem({ filePath: "/media/books/Dune", releaseName: "Dune.Collection-GROUP" }),
    );

    expect(await createDatabaseFiledOrigins(db)(["/media/books/Dune/Dune.epub"])).toEqual({
      "/media/books/Dune/Dune.epub": { source: "handOff", via: "Radarr", release: null },
    });
  });
});
