import { describe, expect, it } from 'vitest';
import { nameOfWait } from './nameOfWait';

const CHOICES = [
  { id: '24', label: 'A day' },
  { id: '168', label: 'A week' },
];

describe('nameOfWait', () => {
  it('names a wait that is one of the choices as the choice is named', () => {
    expect(nameOfWait(24, 'hours', CHOICES)).toBe('A day');
  });

  it('says never for a rule that never gives up', () => {
    expect(nameOfWait(null, 'hours', CHOICES)).toBe('Never');
  });

  it('counts any other wait in its own unit', () => {
    expect(nameOfWait(36, 'hours', CHOICES)).toBe('36 hours');
    expect(nameOfWait(1, 'hours', CHOICES)).toBe('1 hour');
    expect(nameOfWait(45, 'minutes', CHOICES)).toBe('45 minutes');
  });
});
