import { boundedAnswer } from "@ValenceServer/linking/boundedAnswer";
import { createPeerFetch } from "@ValenceServer/linking/createPeerFetch";
import type { Resolve } from "@ValenceServer/live/isPublicWebAddress";
import { z } from "zod";
import { PairAnswerSchema, ServerIdentitySchema } from "@ValenceContracts/schemas/LinkedServer";
import {
  FederationActivityListSchema,
  SharedLibrariesSchema,
} from "@ValenceContracts/schemas/LinkSharing";
import { FEDERATION_PATH } from "@ValenceServer/linking/FEDERATION_PATH";
import type { FederationActivity, SharedLibrary } from "@ValenceContracts/schemas/LinkSharing";
import { CataloguePageSchema } from "@ValenceServer/linking/catalogue/CataloguePageSchema";
import type { ServerPicture } from "@ValenceServer/linking/createServerPictures";
import type { CataloguePage } from "@ValenceServer/linking/catalogue/CataloguePageSchema";
import type {
  PairAnswer,
  PairRequest,
  ServerIdentity,
} from "@ValenceContracts/schemas/LinkedServer";

const WAITS_MS = 8000;

const ANSWERS_WITHIN_MS = 60_000;

const PairRefusalSchema = z.object({ code: z.string() });

type PeerAnswer<Answer> =
  | { kind: "answered"; answer: Answer }
  | { kind: "refused"; code: string }
  | { kind: "unreachable" };

type PeerClient = {
  identityAt: (address: string) => Promise<ServerIdentity | null>;
  pictureAt: (address: string) => Promise<ServerPicture | null>;
  pair: (address: string, request: PairRequest) => Promise<PeerAnswer<PairAnswer>>;
  pairingState: (
    address: string,
    pairingId: string,
    token: string,
  ) => Promise<PeerAnswer<PairAnswer>>;
  tellUnlinked: (address: string, token: string) => Promise<boolean>;
  tellChanged: (address: string, token: string) => Promise<boolean>;
  libraries: (
    address: string,
    token: string,
  ) => Promise<
    PeerAnswer<{ libraries: SharedLibrary[]; allowsDownloads: boolean; takesRequests: boolean }>
  >;
  activity: (
    address: string,
    token: string,
    since?: Date,
  ) => Promise<PeerAnswer<FederationActivity[]>>;
  catalogue: (
    address: string,
    token: string,
    libraryId: string,
    after: string | null,
  ) => Promise<PeerAnswer<CataloguePage>>;
  passThrough: (
    address: string,
    token: string,
    route: string,
    init: { method: string; headers: Headers; body?: ArrayBuffer },
  ) => Promise<Response | null>;
};

/**
 * How this server talks to another Valence it is linking with. Every call gives up after a few
 * seconds, since a server that is asleep should not hold an admin's page open, and nothing the
 * other server answers is believed until it has been read through its schema — except what is
 * passed through for somebody watching, reading or listening, which is a picture, a page or a
 * stream handed back as it comes, and runs as long as it is watched once it has begun to answer
 * within a minute. Nothing read whole is read past the size any answer should be.
 *
 * @param fetcher - How a request is sent, injectable for tests.
 * @param resolve - What a name resolves to, injectable for tests.
 * @param mostBytes - The most of an answer read whole, injectable for tests.
 * @returns The client.
 */
const createPeerClient = (
  fetcher?: typeof fetch,
  resolve?: Resolve,
  mostBytes?: number,
): PeerClient => {
  const peerFetch = createPeerFetch(fetcher, resolve);

  const send = async <Answer>(
    address: string,
    path: string,
    init: RequestInit,
    schema: z.ZodType<Answer>,
  ): Promise<PeerAnswer<Answer>> => {
    try {
      const response = await peerFetch(`${address}${FEDERATION_PATH}${path}`, {
        ...init,
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          ...init.headers,
        },
        signal: AbortSignal.timeout(WAITS_MS),
      });
      const body = await boundedAnswer(response, mostBytes).json();

      if (!response.ok) {
        const refusal = PairRefusalSchema.safeParse(body);

        return {
          kind: "refused",
          code: refusal.success ? refusal.data.code : `${response.status}`,
        };
      }

      const read = schema.safeParse(body);

      return read.success ? { kind: "answered", answer: read.data } : { kind: "unreachable" };
    } catch {
      return { kind: "unreachable" };
    }
  };

  return {
    identityAt: async (address) => {
      const answered = await send(address, "/server", { method: "GET" }, ServerIdentitySchema);

      return answered.kind === "answered" ? answered.answer : null;
    },
    pictureAt: async (address) => {
      try {
        const response = await peerFetch(`${address}${FEDERATION_PATH}/server/picture`, {
          signal: AbortSignal.timeout(WAITS_MS),
        });

        return response.ok
          ? {
              body: new Uint8Array(await boundedAnswer(response, mostBytes).arrayBuffer()),
              contentType: response.headers.get("content-type") ?? "",
            }
          : null;
      } catch {
        return null;
      }
    },
    pair: (address, request) =>
      send(address, "/pair", { method: "POST", body: JSON.stringify(request) }, PairAnswerSchema),
    pairingState: (address, pairingId, token) =>
      send(
        address,
        `/pair/${encodeURIComponent(pairingId)}`,
        { method: "GET", headers: { authorization: `Bearer ${token}` } },
        PairAnswerSchema,
      ),
    tellUnlinked: async (address, token) => {
      const answered = await send(
        address,
        "/unlink",
        { method: "POST", headers: { authorization: `Bearer ${token}` }, body: "{}" },
        z.object({ isUnlinked: z.boolean() }),
      );

      return answered.kind === "answered";
    },
    tellChanged: async (address, token) => {
      const answered = await send(
        address,
        "/changed",
        { method: "POST", headers: { authorization: `Bearer ${token}` }, body: "{}" },
        z.object({ isHeard: z.boolean() }),
      );

      return answered.kind === "answered";
    },
    libraries: async (address, token) => {
      const answered = await send(
        address,
        "/libraries",
        { method: "GET", headers: { authorization: `Bearer ${token}` } },
        SharedLibrariesSchema,
      );

      return answered;
    },
    activity: async (address, token, since) => {
      const answered = await send(
        address,
        `/activity${since === undefined ? "" : `?since=${encodeURIComponent(since.toISOString())}`}`,
        { method: "GET", headers: { authorization: `Bearer ${token}` } },
        FederationActivityListSchema,
      );

      return answered.kind === "answered"
        ? { kind: "answered", answer: answered.answer.entries }
        : answered;
    },
    catalogue: (address, token, libraryId, after) =>
      send(
        address,
        `/catalogue/${encodeURIComponent(libraryId)}${after === null ? "" : `?after=${encodeURIComponent(after)}`}`,
        { method: "GET", headers: { authorization: `Bearer ${token}` } },
        CataloguePageSchema,
      ),
    passThrough: async (address, token, route, init) => {
      const headers = new Headers(init.headers);

      headers.set("authorization", `Bearer ${token}`);

      const giveUp = new AbortController();
      const waiting = setTimeout(() => {
        giveUp.abort();
      }, ANSWERS_WITHIN_MS);

      return peerFetch(`${address}${FEDERATION_PATH}${route}`, {
        method: init.method,
        headers,
        signal: giveUp.signal,
        ...(init.body === undefined ? {} : { body: init.body }),
      })
        .catch(() => null)
        .finally(() => {
          clearTimeout(waiting);
        });
    },
  };
};

export type { PeerAnswer, PeerClient };

export { createPeerClient };
