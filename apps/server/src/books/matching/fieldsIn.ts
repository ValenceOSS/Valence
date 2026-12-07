import { z } from 'zod';
import { AudiobookFieldSchema } from '@ValenceContracts/schemas/AudiobookMatch';
import type { AudiobookField } from '@ValenceContracts/schemas/AudiobookMatch';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';

const FieldsSchema = z.array(AudiobookFieldSchema.nullable().catch(null)).catch([]);

/**
 * The fields a book keeps from a match, read from what the database holds for them: a list of field
 * names, any it does not know left out, and nothing at all where nothing was kept.
 *
 * @param held - What was stored.
 * @returns The fields.
 */
const fieldsIn = (held: JsonValue | null | undefined): Set<AudiobookField> =>
  new Set(
    (held === null || held === undefined ? [] : FieldsSchema.parse(held)).filter(
      (field) => field !== null,
    ),
  );

export { fieldsIn };
