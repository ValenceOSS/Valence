import type { Message } from "@ValenceI18n/MessageSchema";
import { toMessage } from "@ValenceI18n/toMessage";
import type { ImportRunOptions } from "@ValenceServer/imports/ImportRecords";
import type { SourceUser } from "@ValenceServer/imports/SourceReader";

/**
 * Why somebody on the source is left out of an import, where they are.
 *
 * @param user - The person.
 * @param options - Who the administrator chose to leave out.
 * @returns Why they are left out, or null where they come across.
 */
const skipReasonOf = (
  user: SourceUser,
  options: Pick<ImportRunOptions, "skipUserIds">,
): Message | null => {
  if (options.skipUserIds.includes(user.id)) {
    return toMessage("server.imports.skipReasonOf.youLeftThemOut");
  }

  if (user.access === "needsPin") {
    return toMessage("server.imports.skipReasonOf.theirPinWasNotGiven");
  }

  return null;
};

export { skipReasonOf };
