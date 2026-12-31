import { z } from "zod";
import { RemoteRefusalSchema } from "@ValenceSDK/remoteFiles/RemoteRefusalSchema";

const RefusedSchema = z.object({ refused: RemoteRefusalSchema });

type Refused = z.infer<typeof RefusedSchema>;

export type { Refused };

export { RefusedSchema };
