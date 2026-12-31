import { z } from "zod";
import { sendToServer } from "@ValenceClient/admin/sendToServer";

const QueuedSchema = z.object({ jobId: z.string().nullable() });

/**
 * Asks the server to read some of a library's files again, and every file in the folders they are
 * in, which is how a file a scan could not read gets another try.
 *
 * @param libraryId - The library the files are in.
 * @param paths - The files.
 * @returns The job reading them, nothing where none of them is in the library, or why it was
 *   refused.
 */
const readLibraryFilesAgain = (libraryId: string, paths: readonly string[]) =>
  sendToServer(
    `/api/libraries/${encodeURIComponent(libraryId)}/read-again`,
    { method: "POST", body: { paths } },
    QueuedSchema,
  );

export { readLibraryFilesAgain };
