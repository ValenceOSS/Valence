import { z } from 'zod';
import {
  UPLOAD_PIECE_BYTES,
  UploadPiecesSchema,
  UploadStartedSchema,
} from '@ValenceContracts/schemas/UploadPieces';
import {
  forgetUnfinishedUpload,
  keyOfUpload,
  readUnfinishedUploads,
  rememberUnfinishedUpload,
} from '@ValenceClient/library/unfinishedUploads';
import { sendBody } from '@ValenceClient/library/sendBody';
import type { SendBody } from '@ValenceClient/library/sendBody';

const UploadedSchema = z.object({ path: z.string(), bytes: z.number().int().nonnegative() });

const ErrorBodySchema = z.object({ error: z.string() });

const TRIES = 4;

type Uploaded = z.infer<typeof UploadedSchema>;

type UploadOptions = {
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
  pauseFor?: (milliseconds: number) => Promise<void>;
  send?: SendBody;
};

/**
 * Reads what the server said about a request it would not answer, in its own words where it gave
 * any.
 *
 * @param response - What it answered.
 * @returns An error carrying those words.
 */
const refusalFrom = async (response: Response): Promise<Error> => {
  const parsed = ErrorBodySchema.safeParse(await response.json().catch(() => null));

  return new Error(parsed.success ? parsed.data.error : 'The file could not be uploaded.');
};

/**
 * Waits a while, the way an upload does between tries.
 *
 * @param milliseconds - How long.
 */
const pause = (milliseconds: number): Promise<void> =>
  new Promise((done) => {
    setTimeout(done, milliseconds);
  });

/**
 * Sends one file from this device into a library, never holding it whole in memory on either end.
 *
 * A file no larger than a piece goes as the body of a single request. A larger one goes in pieces,
 * each its own request, so that a proxy capping what one request may carry — Cloudflare's is 100 MB
 * — lets it through: each piece is tried again where the connection drops or the server stumbles,
 * after asking which pieces already arrived so none is sent twice.
 *
 * An upload that stops part of the way — the page closed, the connection gave out, the server
 * restarted — is remembered on this device, and the same file sent again carries on from the pieces
 * the server already has. Only one that is stopped on purpose, or that the server refused outright,
 * is thrown away on both ends.
 *
 * @param libraryId - The library to put it in.
 * @param path - Where in the library it goes, with `/` between folders.
 * @param file - The file itself.
 * @param options - Told how much has arrived as it goes, a signal that cancels it, and how to send
 *   a body where the host can say how much of it has left as it goes.
 * @returns Where it was put, and how much arrived.
 * @throws With the server's own words where it would not take it, which say what to change.
 */
const uploadMedia = async (
  libraryId: string,
  path: string,
  file: File,
  { onProgress, signal, pauseFor = pause, send = sendBody }: UploadOptions = {},
): Promise<Uploaded> => {
  const uploads = `/api/libraries/${libraryId}/uploads`;

  if (file.size <= UPLOAD_PIECE_BYTES) {
    const response = await send(
      `${uploads}?${new URLSearchParams({ path }).toString()}`,
      { method: 'POST', body: file, signal },
      (sent) => {
        onProgress?.(file.size === 0 ? 0 : sent / file.size);
      },
    );

    if (!response.ok) {
      throw await refusalFrom(response);
    }

    onProgress?.(1);

    return UploadedSchema.parse(await response.json());
  }

  const key = keyOfUpload(libraryId, path, file);
  const held = readUnfinishedUploads(libraryId).find((one) => one.key === key) ?? null;
  const carriedOn =
    held === null
      ? null
      : await fetch(`${uploads}/${held.uploadId}`, { signal: signal ?? null }).catch(() => null);
  const carried =
    held !== null && carriedOn?.ok === true
      ? {
          ...UploadPiecesSchema.parse(await carriedOn.json()),
          uploadId: held.uploadId,
          pieceBytes: held.pieceBytes,
        }
      : null;

  if (held !== null && carried === null && carriedOn !== null) {
    forgetUnfinishedUpload(key);
  }

  const begun =
    carried === null
      ? await fetch(
          `${uploads}/start?${new URLSearchParams({ path, bytes: file.size.toString() }).toString()}`,
          { method: 'POST', signal: signal ?? null },
        )
      : null;

  if (begun !== null && !begun.ok) {
    throw await refusalFrom(begun);
  }

  const { uploadId, pieceBytes, pieces } =
    carried ?? UploadStartedSchema.parse(await begun?.json());
  const upload = `${uploads}/${uploadId}`;
  let received = new Set<number>(carried?.received ?? []);
  let isForGood = false;
  const bytesOfPiece = (index: number) =>
    Math.max(0, Math.min(pieceBytes, file.size - index * pieceBytes));
  const arrivedBytes = () => [...received].reduce((sum, index) => sum + bytesOfPiece(index), 0);

  if (carried === null) {
    rememberUnfinishedUpload({
      key,
      libraryId,
      path,
      bytes: file.size,
      uploadId,
      pieceBytes,
      startedAt: new Date().toISOString(),
    });
  } else {
    onProgress?.(arrivedBytes() / file.size);
  }

  try {
    for (let index = 0; index < pieces; index += 1) {
      for (let tried = 1; !received.has(index); tried += 1) {
        const before = arrivedBytes();
        const sent = await send(
          `${upload}/pieces/${index.toString()}`,
          {
            method: 'PUT',
            body: file.slice(index * pieceBytes, (index + 1) * pieceBytes),
            signal,
          },
          (bytes) => {
            onProgress?.((before + bytes) / file.size);
          },
        ).catch((error: Error) => {
          if (signal?.aborted === true || tried >= TRIES) {
            throw error;
          }

          return null;
        });

        if (sent?.ok === true) {
          received = new Set(UploadPiecesSchema.parse(await sent.json()).received);
        } else if (sent !== null && (sent.status < 500 || tried >= TRIES)) {
          isForGood = sent.status < 500;

          throw await refusalFrom(sent);
        } else {
          await pauseFor(tried * 1000);

          const asked = await fetch(upload, { signal: signal ?? null }).catch(() => null);

          if (asked?.ok === true) {
            received = new Set(UploadPiecesSchema.parse(await asked.json()).received);
          }
        }

        onProgress?.(arrivedBytes() / file.size);
      }
    }

    const finished = await fetch(`${upload}/finish`, { method: 'POST', signal: signal ?? null });

    if (!finished.ok) {
      isForGood = finished.status < 500;

      throw await refusalFrom(finished);
    }

    forgetUnfinishedUpload(key);

    return UploadedSchema.parse(await finished.json());
  } catch (error) {
    if (isForGood || signal?.aborted === true) {
      forgetUnfinishedUpload(key);
      await fetch(upload, { method: 'DELETE' }).catch(() => null);
    }

    throw error;
  }
};

export { uploadMedia };
