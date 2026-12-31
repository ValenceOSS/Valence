import { z } from "zod";
import { HouseholdSchema } from "@ValenceContracts/schemas/Household";
import { SetupStateSchema } from "@ValenceContracts/schemas/SetupLink";
import { ViewerProfileSchema } from "@ValenceContracts/schemas/ViewerProfile";

const AccountSetupSchema = z.object({
  state: SetupStateSchema,
  expiresAt: z.string().nullable(),
});

const AccountSchema = z.object({
  id: z.string(),
  name: z.string(),
  username: z.string().nullable().default(null),
  email: z.string().nullable(),
  discordId: z.string().nullable().default(null),
  createdAt: z.string(),
  isBanned: z.boolean(),
  banReason: z.string().nullable(),
  position: z.number().nullable(),
  isAdministrator: z.boolean(),
  face: HouseholdSchema.nullable(),
  profile: ViewerProfileSchema.nullish(),
  roles: z.array(z.string()),
  canSignIn: z.boolean().default(true),
  lastSignedInAt: z.string().nullable().default(null),
  setup: AccountSetupSchema.default({ state: "none", expiresAt: null }),
});

const DiscordIdSchema = z
  .string()
  .trim()
  .regex(/^\d{17,20}$/);

const AccountListSchema = z.object({
  accounts: z.array(AccountSchema),
  canEmailSetupLinks: z.boolean().default(false),
  outOfReach: z.array(z.string()).default([]),
});

type Account = z.infer<typeof AccountSchema>;
type AccountList = z.infer<typeof AccountListSchema>;
type AccountSetup = z.infer<typeof AccountSetupSchema>;

export type { Account, AccountList, AccountSetup };

export { AccountListSchema, AccountSchema, AccountSetupSchema, DiscordIdSchema };
