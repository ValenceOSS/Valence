import { describe, expect, it } from 'vitest';
import { seekInARecording } from '@ValenceClient/live/seekInARecording';

const HOUR = 3600;

describe('seekInARecording', () => {
  it('seeks within what has been made', () => {
    expect(seekInARecording({ to: 40, from: 0, made: 90, runsFor: HOUR })).toStrictEqual({
      kind: 'within',
      to: 40,
    });
  });

  it('starts again from the minute sought past what has been made', () => {
    expect(seekInARecording({ to: 25 * 60 + 30, from: 0, made: 90, runsFor: HOUR })).toStrictEqual({
      kind: 'from',
      from: 25 * 60,
      to: 30,
    });
  });

  it('seeks within a stream that began part-way through, counted from where it began', () => {
    expect(seekInARecording({ to: 26 * 60, from: 25 * 60, made: 90, runsFor: HOUR })).toStrictEqual(
      { kind: 'within', to: 60 },
    );
  });

  it('starts again from earlier where it is sought before the stream began', () => {
    expect(seekInARecording({ to: 70, from: 25 * 60, made: 90, runsFor: HOUR })).toStrictEqual({
      kind: 'from',
      from: 60,
      to: 10,
    });
  });

  it('starts at least a minute before the end, and never before the start', () => {
    expect(seekInARecording({ to: HOUR + 50, from: 0, made: 0, runsFor: HOUR })).toStrictEqual({
      kind: 'from',
      from: HOUR - 60,
      to: 60,
    });
    expect(seekInARecording({ to: -5, from: 120, made: 30, runsFor: HOUR })).toStrictEqual({
      kind: 'from',
      from: 0,
      to: 0,
    });
  });
});
