import type { ScanResult } from '@ValenceContracts/schemas/Library';
import { t } from '@ValenceI18n/t';

/**
 * Says what a scan changed in the few words a table cell has room for. "Scanned an hour ago" and
 * "scanned an hour ago, removed two hundred items" answer the same question, and only the second
 * tells an operator their mount was missing. Files set aside as missing, and found again, are
 * counted after the rest.
 *
 * @param result What the last scan counted.
 */
const describeScanResult = (result: ScanResult): string => {
  const { added, updated, removed, failed, missing = 0, returned = 0 } = result;

  if (
    added === 0 &&
    updated === 0 &&
    removed === 0 &&
    failed === 0 &&
    missing === 0 &&
    returned === 0
  ) {
    return t('client.admin.describeScanResult.nothingChanged');
  }

  const counts = [
    ...(added === 0 ? [] : [t('server.jobs.phase.arrived', { count: added })]),
    ...(updated === 0 ? [] : [t('client.admin.describeScanResult.changed', { count: updated })]),
    ...(removed === 0 ? [] : [t('common.count.removed', { count: removed })]),
    ...(missing === 0 ? [] : [t('common.count.missingFiles', { count: missing })]),
    ...(returned === 0 ? [] : [t('common.count.returnedFiles', { count: returned })]),
    ...(failed === 0 ? [] : [t('common.count.unreadable', { count: failed })]),
  ];

  return counts.join(' ');
};

export { describeScanResult };
