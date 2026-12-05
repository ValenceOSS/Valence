import { describe, expect, it } from 'vitest';
import { JOB_RUN_FILTERS } from '@ValenceContracts/schemas/JobRun';
import { RUN_FILTER_LOOKS } from './RUN_FILTER_LOOKS';

describe('RUN_FILTER_LOOKS', () => {
  it('names every status a run can be filtered by, in the words its badge uses', () => {
    expect(JOB_RUN_FILTERS.map((filter) => RUN_FILTER_LOOKS[filter].label)).toEqual([
      'Queued',
      'Running',
      'Done',
      'Done with issues',
      'Failed',
      'Stopped',
    ]);
  });

  it('gives runs with issues the amber of their badge, apart from the green of a clean run', () => {
    expect(RUN_FILTER_LOOKS.withIssues.dot).toBe('bg-warning');
    expect(RUN_FILTER_LOOKS.completed.dot).toBe('bg-success');
  });
});
