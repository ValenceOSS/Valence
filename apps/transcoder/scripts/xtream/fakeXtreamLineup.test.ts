import { describe, expect, it } from 'vitest';
import { fakeXtreamLineup } from './fakeXtreamLineup';

const ORIGIN = 'http://127.0.0.1:8440';

describe('fakeXtreamLineup', () => {
  it('lists every genre of one region before the next region', () => {
    const { categories } = fakeXtreamLineup(20, 9, ORIGIN);

    expect(categories.map((category) => category.category_name)).toStrictEqual([
      'UK | News',
      'UK | Sport',
      'UK | Entertainment',
      'UK | Kids',
      'UK | Films',
      'UK | Music',
      'UK | Documentaries',
      'US | News',
      'US | Sport',
    ]);
    expect(categories[0]).toStrictEqual({
      category_id: '1',
      category_name: 'UK | News',
      parent_id: 0,
    });
  });

  it('numbers category names once every region has had every genre', () => {
    const { categories } = fakeXtreamLineup(71, 71, ORIGIN);

    expect(categories.at(-1)?.category_name).toBe('UK | News 2');
  });

  it('deals channels across the categories in turn, numbered within each', () => {
    const { streams } = fakeXtreamLineup(4, 2, ORIGIN);

    expect(streams.map((stream) => [stream.name, stream.category_id])).toStrictEqual([
      ['UK News 1', '1'],
      ['UK Sport 1', '2'],
      ['UK News 2', '1'],
      ['UK Sport 2', '2'],
    ]);
  });

  it('shapes a channel as panels do, with stream ids that do not count from one', () => {
    const [first] = fakeXtreamLineup(1, 1, ORIGIN).streams;

    expect(first).toStrictEqual({
      num: 1,
      name: 'UK News 1',
      stream_type: 'live',
      stream_id: 10_003,
      stream_icon: `${ORIGIN}/images/10003.png`,
      epg_channel_id: 'uk-news-1.fake',
      added: '1764547200',
      is_adult: '0',
      category_id: '1',
      category_ids: [1],
      custom_sid: '',
      tv_archive: 0,
      direct_source: '',
      tv_archive_duration: 0,
    });
  });

  it('leaves some channels with no logo, a logo that is not there, or no guide id', () => {
    const { streams } = fakeXtreamLineup(13, 1, ORIGIN);

    expect(streams[6]?.epg_channel_id).toBe('');
    expect(streams[9]?.stream_icon).toBe('');
    expect(streams[12]?.stream_icon).toBe(`${ORIGIN}/images/gone-10039.png`);
  });

  it('is the same every time for the same counts', () => {
    expect(fakeXtreamLineup(30, 4, ORIGIN)).toStrictEqual(fakeXtreamLineup(30, 4, ORIGIN));
  });
});
