import { z } from 'zod';
import { platformInUse } from '@ValenceClient/platform/installPlatform';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import { SERVER_NAMES_KEY } from '@ValenceClient/session/SERVER_NAMES_KEY';

const HeldNamesSchema = z.record(
  z.string().min(1),
  z.object({ name: z.string().nullable(), isHeard: z.boolean() }),
);

/**
 * The names kept for the servers this client has used, each with whether it was heard on the
 * network or read from the server's brand.
 *
 * @returns Each address's name, or none where nothing was kept or it cannot be read.
 */
const heldServerNames = (): z.infer<typeof HeldNamesSchema> => {
  const held = platformInUse().store.read(SERVER_NAMES_KEY);

  if (held === null) {
    return {};
  }

  try {
    const read = HeldNamesSchema.safeParse(JsonValueSchema.parse(JSON.parse(held)));

    return read.success ? read.data : {};
  } catch {
    return {};
  }
};

export { heldServerNames };
