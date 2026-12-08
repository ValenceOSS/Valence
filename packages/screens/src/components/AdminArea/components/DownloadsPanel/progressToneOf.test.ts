import { describe, expect, it } from 'vitest';
import { progressToneOf } from './progressToneOf';

describe('progressToneOf', () => {
  it('colours a bar the way its badge is coloured', () => {
    expect(progressToneOf('success')).toBe('success');
    expect(progressToneOf('danger')).toBe('danger');
    expect(progressToneOf('warning')).toBe('warning');
  });

  it('greys a download that waits or is held', () => {
    expect(progressToneOf('quiet')).toBe('quiet');
    expect(progressToneOf('waiting')).toBe('quiet');
    expect(progressToneOf('ended')).toBe('quiet');
  });

  it('leaves a download that is going plain', () => {
    expect(progressToneOf('busy')).toBe('primary');
  });
});
