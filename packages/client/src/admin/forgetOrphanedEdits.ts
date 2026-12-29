import { changeOnServer } from '@ValenceClient/query/changeOnServer';
import { OrphanOutcomeSchema } from '@ValenceContracts/schemas/OrphanedEdits';
import type { ForgetOrphanRequest, OrphanOutcome } from '@ValenceContracts/schemas/OrphanedEdits';
import { t } from '@ValenceI18n/t';

/**
 * Throws away the edits of a title that has gone.
 *
 * @param request - The library, and the gone title's key.
 * @returns How many edits went.
 * @throws With the server's words where it would not throw them away.
 */
const forgetOrphanedEdits = async (request: ForgetOrphanRequest): Promise<OrphanOutcome> =>
  OrphanOutcomeSchema.parse(
    await changeOnServer(
      '/api/admin/titles/orphans/forget',
      { method: 'POST', json: request },
      t('client.admin.fetchCorrections.thatCouldNotBeChanged'),
    ),
  );

export { forgetOrphanedEdits };
