import type { Message } from "@ValenceI18n/MessageSchema";

type FilesJudged = {
  refusal: Message | null;
  skipping: readonly string[];
  letting?: readonly string[];
};

export type { FilesJudged };
