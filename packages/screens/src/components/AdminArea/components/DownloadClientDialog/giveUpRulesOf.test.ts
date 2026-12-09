import { describe, expect, it } from 'vitest';
import { giveUpRulesOf } from './giveUpRulesOf';

describe('giveUpRulesOf', () => {
  it('gives a torrent client every rule', () => {
    expect(giveUpRulesOf('qbittorrent', null)).toEqual([
      'metadataMinutes',
      'stalledHours',
      'slowHours',
      'refusesUnknownFiles',
    ]);
    expect(giveUpRulesOf('transmission', null)).toHaveLength(4);
  });

  it('gives a Usenet client or direct downloads only the rule for being too slow', () => {
    expect(giveUpRulesOf('sabnzbd', null)).toEqual(['slowHours']);
    expect(giveUpRulesOf('nzbget', null)).toEqual(['slowHours']);
    expect(giveUpRulesOf('direct', null)).toEqual(['slowHours']);
  });

  it('goes by what a plugin’s client fetches', () => {
    expect(giveUpRulesOf('plugin', { protocol: 'torrent' })).toHaveLength(4);
    expect(giveUpRulesOf('plugin', { protocol: 'usenet' })).toEqual(['slowHours']);
    expect(giveUpRulesOf('plugin', null)).toEqual(['slowHours']);
  });
});
