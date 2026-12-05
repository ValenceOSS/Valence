import { describe, expect, it } from 'vitest';
import { fakeXtreamGuide } from './fakeXtreamGuide';
import { fakeXtreamLineup } from './fakeXtreamLineup';
import { fakeProgrammeAt } from './fakeProgrammeAt';

const NOW = new Date('2026-12-04T10:20:00Z');

const guideOf = (channels: number): string =>
  [...fakeXtreamGuide(fakeXtreamLineup(channels, 1, 'http://fake').streams, NOW)].join('');

describe('fakeXtreamGuide', () => {
  it('names every channel that has a guide id, and only those', () => {
    const guide = guideOf(7);

    expect(guide.match(/<channel /gu)).toHaveLength(6);
    expect(guide).toContain(
      '<channel id="uk-news-1.fake"><display-name>UK News 1</display-name></channel>',
    );
    expect(guide).not.toContain('uk-news-7.fake');
  });

  it('gives each an hour-long programme from two hours before now to a day after', () => {
    const programmes = guideOf(1).match(/<programme [^>]+>/gu) ?? [];

    expect(programmes).toHaveLength(26);
    expect(programmes[0]).toBe(
      '<programme start="20261204080000 +0000" stop="20261204090000 +0000" channel="uk-news-1.fake">',
    );
    expect(programmes.at(-1)).toBe(
      '<programme start="20261205090000 +0000" stop="20261205100000 +0000" channel="uk-news-1.fake">',
    );
  });

  it('names each programme from the schedule for its channel, hour by hour', () => {
    const { title, description } = fakeProgrammeAt(
      'UK News 1',
      Date.parse('2026-12-04T10:00:00Z') / (60 * 60 * 1000),
    );

    expect(guideOf(1)).toContain(`<title>${title}</title><desc>${description}</desc>`);
  });

  it('is a whole XMLTV document', () => {
    const guide = guideOf(2);

    expect(guide.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<tv ')).toBe(true);
    expect(guide.endsWith('</tv>\n')).toBe(true);
  });

  it('writes a piece per channel rather than the whole guide at once', () => {
    const pieces = [...fakeXtreamGuide(fakeXtreamLineup(3, 1, 'http://fake').streams, NOW)];

    expect(pieces).toHaveLength(1 + 3 + 3 + 1);
  });
});
