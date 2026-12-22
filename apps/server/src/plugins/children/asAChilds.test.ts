import { describe, expect, it } from 'vitest';
import type { PluginEvent } from '@ValenceSDK/host/PluginDefinition';
import { asAChilds } from './asAChilds';

const PAUSED: PluginEvent = {
  topic: 'playback.paused',
  occurredAt: '2026-10-31T12:00:00.000Z',
  accountId: 'account-1',
  profileId: 'child-1',
  mediaId: 'item-1',
  positionSeconds: 70,
  durationSeconds: 1000,
  client: { kind: 'browser', label: 'Chrome on Mac' },
};

describe('asAChilds', () => {
  it('says it is a child’s, without their account or the app they were on', () => {
    expect(asAChilds(PAUSED)).toEqual({
      ...PAUSED,
      accountId: null,
      client: null,
      isChild: true,
    });
  });

  it('adds neither where the event never had them', () => {
    const { accountId: _account, client: _client, ...bare } = PAUSED;

    expect(asAChilds(bare)).toEqual({ ...bare, isChild: true });
  });
});
