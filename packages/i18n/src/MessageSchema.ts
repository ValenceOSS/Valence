import { z } from "zod";

type Message = {
  code: string | null;
  message: string;
  values: MessageValues;
};

type MessageValues = { [name: string]: string | number | Message };

const MessageSchema: z.ZodType<Message, Message> = z
  .object({
    code: z.string().nullable(),
    message: z.string(),
    get values() {
      return MessageValuesSchema;
    },
  })
  .meta({ id: "Message" });

const MessageValuesSchema: z.ZodType<MessageValues, MessageValues> = z
  .record(z.string(), z.union([z.string(), z.number(), z.lazy(() => MessageSchema)]))
  .meta({ id: "MessageValues" });

export { MessageSchema, MessageValuesSchema };
export type { Message, MessageValues };
