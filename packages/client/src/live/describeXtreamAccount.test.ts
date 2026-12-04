import { describe, expect, it } from 'vitest';
import { describeXtreamAccount } from '@ValenceClient/live/describeXtreamAccount';

const AT = '2027-01-03T12:00:00.000Z';

const day = new Date(AT).toLocaleDateString(undefined, { dateStyle: 'medium' });

describe('describeXtreamAccount', () => {
  it('says an active account runs until a day, and how many streams it may have open', () => {
    expect(
      describeXtreamAccount({
        status: 'active',
        expiresAt: AT,
        maxConnections: 2,
        activeConnections: null,
      }),
    ).toBe(`Active until ${day} · 2 streams at once`);
    expect(
      describeXtreamAccount({
        status: 'active',
        expiresAt: null,
        maxConnections: 1,
        activeConnections: null,
      }),
    ).toBe('Account active · 1 stream at once');
  });

  it('says when an expired account ran out', () => {
    expect(
      describeXtreamAccount({
        status: 'expired',
        expiresAt: AT,
        maxConnections: null,
        activeConnections: null,
      }),
    ).toBe(`Expired on ${day}`);
    expect(
      describeXtreamAccount({
        status: 'expired',
        expiresAt: null,
        maxConnections: 0,
        activeConnections: null,
      }),
    ).toBe('Account expired');
  });

  it('says a disabled account is disabled, and an account it cannot read is unknown', () => {
    expect(
      describeXtreamAccount({
        status: 'disabled',
        expiresAt: null,
        maxConnections: null,
        activeConnections: null,
      }),
    ).toBe('Disabled by the provider');
    expect(
      describeXtreamAccount({
        status: 'unknown',
        expiresAt: null,
        maxConnections: null,
        activeConnections: null,
      }),
    ).toBe('Account state unknown');
  });

  it('says how many of the streams are in use where the provider said', () => {
    expect(
      describeXtreamAccount({
        status: 'active',
        expiresAt: null,
        maxConnections: 2,
        activeConnections: 1,
      }),
    ).toBe('Account active · 1 of 2 streams in use');
    expect(
      describeXtreamAccount({
        status: 'active',
        expiresAt: null,
        maxConnections: 1,
        activeConnections: 0,
      }),
    ).toBe('Account active · 0 of 1 stream in use');
  });
});
