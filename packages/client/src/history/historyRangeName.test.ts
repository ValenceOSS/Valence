import { describe, expect, it } from 'vitest';
import { HISTORY_SUMMARY_RANGES } from '@ValenceContracts/schemas/HistorySummary';
import { historyRangeName } from './historyRangeName';

describe('historyRangeName', () => {
  it('names every stretch of time as the choice of them says it', () => {
    expect(HISTORY_SUMMARY_RANGES.map((range) => historyRangeName(range))).toEqual([
      'Last 7 days',
      'Last 30 days',
      'Last year',
      'All time',
    ]);
  });
});
