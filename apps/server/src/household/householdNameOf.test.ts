import { describe, expect, it } from 'vitest';
import { householdNameOf } from './householdNameOf';

const DAN = { name: 'Dan', isOwner: true };
const DAD = { name: 'Dad', isOwner: false };

describe('householdNameOf', () => {
  it('calls a one-person account by its one profile, whatever the account once chose', () => {
    expect(householdNameOf({ name: 'dcm', household: 'The Morgans', profiles: [DAN] })).toBe('Dan');
  });

  it('calls an account of several people by its owner, whatever the account once chose', () => {
    expect(householdNameOf({ name: 'dcm', household: 'The Morgans', profiles: [DAD, DAN] })).toBe(
      'Dan',
    );
  });

  it('calls an account of several people by its owner until it has chosen a name', () => {
    expect(householdNameOf({ name: 'dcm', household: null, profiles: [DAD, DAN] })).toBe('Dan');
  });

  it('treats a chosen name of nothing but spaces as no name at all', () => {
    expect(householdNameOf({ name: 'dcm', household: '   ', profiles: [] })).toBe('dcm');
  });

  it('trims the spaces around a name chosen before any profile', () => {
    expect(householdNameOf({ name: 'dcm', household: ' The Morgans ', profiles: [] })).toBe(
      'The Morgans',
    );
  });

  it('falls back to the account’s own name before it has any profile', () => {
    expect(householdNameOf({ name: 'dcm', household: null, profiles: [] })).toBe('dcm');
  });
});
