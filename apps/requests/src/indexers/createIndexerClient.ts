import { readBodyOrFail } from "@ValenceRequests/network/readBodyOrFail";
import { isSingleMagnetLink } from "@ValenceRequests/indexers/isSingleMagnetLink";
import { fetchReleaseLink } from "@ValenceRequests/indexers/fetchReleaseLink";
import type { ReleaseLink } from "@ValenceRequests/indexers/fetchReleaseLink";
import { IndexerFailure } from "@ValenceRequests/indexers/IndexerFailure";
import { pauseAskedFor } from "@ValenceRequests/indexers/pauseAskedFor";
import { indexerEndpoint } from "@ValenceRequests/indexers/indexerEndpoint";
import { readCapabilities } from "@ValenceRequests/indexers/readCapabilities";
import { readIndexerXml } from "@ValenceRequests/indexers/readIndexerXml";
import { readReleases } from "@ValenceRequests/indexers/readReleases";
import { searchParametersFor } from "@ValenceRequests/indexers/searchParametersFor";
import { CaptchaNeeded } from "@ValenceRequests/indexers/CaptchaNeeded";
import { capabilitiesOf } from "@ValenceRequests/cardigann/capabilitiesOf";
import { createCardigannIndexer } from "@ValenceRequests/cardigann/createCardigannIndexer";
import { siteLinkFor } from "@ValenceRequests/cardigann/siteLinkFor";
import { addressToLog } from "@ValenceRequests/indexers/addressToLog";
import { createOpdsCatalogue } from "@ValenceRequests/opds/createOpdsCatalogue";
import { createAnnasArchive } from "@ValenceRequests/annas/createAnnasArchive";
import { asksForBooks } from "@ValenceRequests/indexers/asksForBooks";
import type { AnnasLibrary, ArchiveFetch } from "@ValenceRequests/annas/createAnnasArchive";
import type { GuardFor } from "@ValenceRequests/network/GuardFor";
import type { Solver } from "@ValenceRequests/solver/createSolver";
import type { Pacer } from "@ValenceRequests/indexers/createPacer";
import type { CardigannDefinition } from "@ValenceRequests/cardigann/CardigannDefinitionSchema";
import type { ReleaseFile } from "@ValenceRequests/indexers/ReleaseFile";
import type { SiteClient } from "@ValenceRequests/cardigann/createSiteClient";
import type { SiteSession } from "@ValenceRequests/cardigann/SiteSession";
import type {
  IndexerCapabilities,
  IndexerKind,
  IndexerSettings,
  Release,
  ReleaseSearch,
} from "@ValenceContracts/schemas/Indexer";
import type { SearchResultsReader } from "@ValenceRequests/cardigann/SearchResultsReader";
import { t } from "@ValenceI18n/t";
import { toMessage } from "@ValenceI18n/toMessage";
import { describeNetworkFailure } from "@ValenceRequests/network/describeNetworkFailure";

type IndexerConnection = {
  id: string;
  name: string;
  kind: IndexerKind;
  url: string;
  apiKey: string;
  timeoutSeconds: number;
  requestsPerMinute: number | null;
  categories: readonly number[];
  capabilities: IndexerCapabilities | null;
  definitionId: string | null;
  settings: IndexerSettings;
  session: SiteSession | null;
};

type CreateIndexerClientOptions = {
  fetch: ArchiveFetch;
  pacer: Pacer;
  definitions?: (id: string) => Promise<CardigannDefinition | null>;
  site?: SiteClient;
  onAsked?: (asked: { indexer: string; address: string; found: number }) => void;
  readResults?: SearchResultsReader;
  solver?: Pick<Solver, "fetch"> | null;
  annasLibrary?: AnnasLibrary | null;
  guard?: GuardFor;
};

const MOST_FEED_BYTES = 64 * 1024 * 1024;

/**
 * Asks Torznab and Newznab indexers, OPDS catalogues and Anna's Archive what they can do and what
 * they have, each in its turn and within its own time, and says why in words wherever one could not answer.
 *
 * An indexer made from a Cardigann definition is run by the engine that reads it instead, within the
 * session the connection carries — which the engine changes as it logs in, and the caller keeps.
 * Every request the engine makes to the site waits its turn with the pacer, kept apart by the gap
 * the definition asks for as well as the indexer's own limit, so the many searches one request
 * makes at once reach the site one after another rather than all together.
 *
 * @param fetch - How to ask.
 * @param pacer - What keeps each indexer to its own limit.
 * @param definitions - Where to find a definition by its id.
 * @param site - How the engine reaches the sites definitions describe.
 * @param onAsked - Told of every address a search asked, with its keys masked, and how many
 *   releases it found there, so the log shows what each indexer was really asked.
 * @param readResults - What reads a page of results off the main thread, where there is one.
 * @param solver - The browser that gets past a site's bot check, for Anna's Archive.
 * @param guard - What holds every address that is not an indexer's own to the public internet.
 * @param annasLibrary - Anna's Archive's books as this service keeps them, searched instead of its
 *   site where any are kept.
 * @returns The client.
 */
const createIndexerClient = ({
  fetch,
  pacer,
  definitions,
  site,
  onAsked,
  readResults,
  solver = null,
  annasLibrary = null,
  guard,
}: CreateIndexerClientOptions) => {
  const catalogues = createOpdsCatalogue(
    fetch,
    (catalogue) => pacer.turn(catalogue.id, catalogue.requestsPerMinute),
    guard,
  );

  const archive = createAnnasArchive(
    fetch,
    (indexer) => pacer.turn(indexer.id, indexer.requestsPerMinute),
    solver,
    annasLibrary,
    guard,
  );

  const engineFor = async (indexer: IndexerConnection, isUrgent = false) => {
    const definition =
      definitions === undefined || indexer.definitionId === null
        ? null
        : await definitions(indexer.definitionId);

    if (definition === null || site === undefined) {
      throw new IndexerFailure(
        toMessage("requests.indexers.indexerClient.theDefinitionForThisIndexerIs"),
      );
    }

    indexer.session ??= { cookies: {}, userAgent: null };

    return {
      definition,
      engine: createCardigannIndexer({
        definition,
        settings: indexer.settings,
        siteLink: siteLinkFor(definition, indexer.url),
        session: indexer.session,
        client: site,
        indexer: { id: indexer.id, name: indexer.name },
        timeoutSeconds: indexer.timeoutSeconds,
        wait: () =>
          pacer.turn(
            indexer.id,
            indexer.requestsPerMinute,
            (definition.requestDelay ?? 0) * 1000,
            isUrgent,
          ),
        ...(readResults === undefined ? {} : { readResults }),
        ...(onAsked === undefined
          ? {}
          : {
              onAsked: (address: string, found: number) => {
                onAsked({ indexer: indexer.name, address: addressToLog(address), found });
              },
            }),
      }),
    };
  };

  const ask = async (
    indexer: IndexerConnection,
    parameters: Record<string, string>,
    isUrgent = false,
  ) => {
    await pacer.turn(indexer.id, indexer.requestsPerMinute, 0, isUrgent);

    const address = indexerEndpoint(indexer.url, {
      ...parameters,
      ...(indexer.apiKey === "" ? {} : { apikey: indexer.apiKey }),
    });

    let response: Response;

    try {
      response = await fetch(address, {
        headers: { accept: "application/rss+xml, application/xml, text/xml" },
        signal: AbortSignal.timeout(indexer.timeoutSeconds * 1000),
      });
    } catch (error) {
      throw new IndexerFailure(
        error instanceof Error && error.name === "TimeoutError"
          ? toMessage("requests.indexers.indexerClient.theIndexerDidNotAnswerWithin", {
              timeoutSeconds: indexer.timeoutSeconds.toString(),
            })
          : toMessage("requests.indexers.indexerClient.theIndexerCouldNotBeAskedBecause", {
              detail: error instanceof Error ? describeNetworkFailure(error) : String(error),
            }),
      );
    }

    if (response.status === 401 || response.status === 403) {
      throw new IndexerFailure(toMessage("common.theIndexerRefusedTheAPIKey"));
    }

    if (response.status === 429) {
      throw new IndexerFailure(
        toMessage("requests.indexers.indexerClient.theIndexerSaysItHasBeen"),
        null,
        pauseAskedFor(response.headers.get("retry-after"), Date.now()),
      );
    }

    if (!response.ok) {
      throw new IndexerFailure(
        toMessage("requests.indexers.indexerClient.theIndexerAnsweredStatus", {
          status: response.status.toString(),
        }),
      );
    }

    return readIndexerXml(
      new TextDecoder().decode(await readBodyOrFail(response, MOST_FEED_BYTES)),
    );
  };

  return {
    capabilities: async (indexer: IndexerConnection): Promise<IndexerCapabilities> => {
      if (indexer.kind === "opds") {
        return catalogues.capabilities(indexer);
      }

      if (indexer.kind === "annas") {
        return archive.capabilities(indexer);
      }

      if (indexer.kind !== "cardigann") {
        return readCapabilities(await ask(indexer, { t: "caps" }));
      }

      const { definition, engine } = await engineFor(indexer);
      const answer = indexer.settings["CAPTCHA"];

      if (
        definition.login?.captcha !== undefined &&
        (typeof answer !== "string" || answer.trim() === "")
      ) {
        const captcha = await engine.captcha();

        if (captcha !== null) {
          throw new CaptchaNeeded(captcha.image);
        }
      }

      await engine.search({ query: "" }, []);

      return capabilitiesOf(definition);
    },

    search: async (
      indexer: IndexerConnection,
      search: ReleaseSearch,
      isUrgent = false,
    ): Promise<Release[]> => {
      if (indexer.kind === "opds" || indexer.kind === "annas") {
        if (!asksForBooks(search)) {
          return [];
        }

        const releases = await (indexer.kind === "opds" ? catalogues : archive).search(
          indexer,
          search.query ?? "",
        );

        onAsked?.({
          indexer: indexer.name,
          address: addressToLog(indexer.url),
          found: releases.length,
        });

        return releases;
      }

      if (indexer.kind !== "cardigann") {
        const parameters = searchParametersFor(search, indexer.capabilities, indexer.categories);
        const releases = readReleases(await ask(indexer, parameters, isUrgent), indexer);

        onAsked?.({
          indexer: indexer.name,
          address: addressToLog(indexerEndpoint(indexer.url, parameters)),
          found: releases.length,
        });

        return releases;
      }

      const { engine } = await engineFor(indexer, isUrgent);

      return engine.search(search, search.categories ?? indexer.categories);
    },

    download: async (indexer: IndexerConnection, url: string): Promise<ReleaseFile> => {
      if (url.startsWith("magnet:")) {
        if (!isSingleMagnetLink(url)) {
          throw new Error("That is not one magnet link");
        }

        return { kind: "magnet", url };
      }

      if (indexer.kind === "opds") {
        return catalogues.download(indexer, url);
      }

      if (indexer.kind === "annas") {
        return archive.download(indexer, url);
      }

      if (indexer.kind === "cardigann") {
        const { engine } = await engineFor(indexer);

        return engine.download(url);
      }

      await pacer.turn(indexer.id, indexer.requestsPerMinute);

      let link: ReleaseLink;
      const redirect: { to: URL | null } = { to: null };

      try {
        link = await fetchReleaseLink(
          guard === undefined ? fetch : guard([new URL(indexer.url).host]),
          url,
          AbortSignal.timeout(indexer.timeoutSeconds * 1000),
          (to) => {
            redirect.to = to;
          },
        );
      } catch (error) {
        const said = error instanceof Error ? describeNetworkFailure(error) : String(error);
        const to = redirect.to;

        throw new IndexerFailure(
          toMessage("requests.indexers.indexerClient.theReleaseFileCouldNotBeFetched", {
            detail:
              to === null
                ? said
                : to.host === ""
                  ? t("requests.indexers.indexerClient.afterARedirectToALink", {
                      detail: said,
                      scheme: to.protocol,
                    })
                  : t("requests.indexers.indexerClient.afterARedirectTo", {
                      detail: said,
                      address: `${to.protocol}//${to.host}`,
                    }),
          }),
        );
      }

      if (link.kind === "magnet") {
        if (!isSingleMagnetLink(link.url)) {
          throw new Error("That is not one magnet link");
        }

        return { kind: "magnet", url: link.url };
      }

      const { response } = link;

      const bytes = await readBodyOrFail(response, MOST_FEED_BYTES);

      if (!response.ok || bytes.length === 0) {
        throw new IndexerFailure(
          toMessage("requests.indexers.indexerClient.theIndexerAnsweredTheDownloadWith", {
            status: response.status.toString(),
          }),
        );
      }

      const isNzb = indexer.kind === "newznab";
      const looksRight = isNzb
        ? new TextDecoder().decode(bytes.subarray(0, 2048)).includes("<nzb")
        : bytes[0] === 0x64;

      if (!looksRight) {
        throw new Error("That is not a release file");
      }

      return { kind: isNzb ? "nzb" : "torrent", bytes };
    },
  };
};

type IndexerClient = ReturnType<typeof createIndexerClient>;

export type { IndexerClient, IndexerConnection };

export { createIndexerClient };
