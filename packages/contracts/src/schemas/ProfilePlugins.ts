import { z } from 'zod';

const ProfilePluginSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  isAllowed: z.boolean(),
});

const ProfilePluginsSchema = z.object({ plugins: z.array(ProfilePluginSchema) });

const AllowPluginSchema = z.object({ isAllowed: z.boolean() });

type ProfilePlugin = z.infer<typeof ProfilePluginSchema>;

export type { ProfilePlugin };

export { AllowPluginSchema, ProfilePluginSchema, ProfilePluginsSchema };
