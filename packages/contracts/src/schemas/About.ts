import { z } from "zod";
import { ClientKindSchema } from "@ValenceContracts/schemas/ClientKind";

const AboutSchema = z.object({
  version: z.string().optional(),
  commit: z.string().optional(),
  features: z.array(z.string()).default([]),
  isDemo: z.boolean().optional(),
  closedApps: z.array(ClientKindSchema).optional(),
  showsCalendar: z.boolean().optional(),
  canResetPassword: z.boolean().optional(),
});

export type About = z.infer<typeof AboutSchema>;
export { AboutSchema };
