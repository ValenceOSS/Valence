import { z } from "zod";
import { ICON_NAMES } from "@ValenceSDK/surface/ICON_NAMES";

const IconNameSchema = z.enum(ICON_NAMES);

type IconName = z.infer<typeof IconNameSchema>;

export type { IconName };

export { IconNameSchema };
