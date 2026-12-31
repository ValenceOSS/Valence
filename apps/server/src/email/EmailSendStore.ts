import type { Message } from "@ValenceI18n/MessageSchema";
import type { EmailKind, EmailSend } from "@ValenceContracts/schemas/EmailSend";

type EmailSendRecord = {
  kind: EmailKind;
  recipient: string;
  idempotencyKey: string;
  failure: Message | null;
};

type EmailSendStore = {
  wasSent: (idempotencyKey: string) => Promise<boolean>;
  record: (send: EmailSendRecord) => Promise<void>;
  recent: (limit: number) => Promise<EmailSend[]>;
};

export type { EmailSendRecord, EmailSendStore };
