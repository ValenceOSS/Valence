import { describe, expect, it } from 'vitest';
import { editsWith } from './editsWith';

const beneath = [
  { title: 'Chapter 1', startSeconds: 0, endSeconds: 10 },
  { title: null, startSeconds: 10, endSeconds: 20 },
];

const untouched = { beneath, shown: beneath, lastsSeconds: 25 };

describe('editsWith', () => {
  it('keeps typed titles, and the one beneath where a field is empty', () => {
    expect(editsWith(untouched, { use: 'found', titles: [' ', ' The Storm '] })).toEqual({
      use: 'found',
      edited: {
        lastsSeconds: 25,
        chapters: [beneath[0], { title: 'The Storm', startSeconds: 10, endSeconds: 20 }],
      },
    });
  });

  it('keeps nothing where nothing differs, or the typed ones are given up', () => {
    expect(editsWith(untouched, { use: 'files', titles: ['Chapter 1', ''] })).toEqual({
      use: 'files',
      edited: null,
    });
    expect(editsWith(untouched, { use: 'files', titles: null })).toEqual({
      use: 'files',
      edited: null,
    });
  });

  it('keeps what was typed before for a chapter not sent, and gives it up for one sent empty', () => {
    const shown = [
      { title: 'Dawn', startSeconds: 0, endSeconds: 10 },
      { title: 'Dusk', startSeconds: 10, endSeconds: 20 },
    ];

    expect(
      editsWith({ beneath, shown, lastsSeconds: 25 }, { use: 'files', titles: ['', null] }),
    ).toEqual({ use: 'files', edited: { lastsSeconds: 25, chapters: [beneath[0], shown[1]] } });
  });

  it('goes on editing chapters whose set beneath has gone', () => {
    expect(
      editsWith(
        { beneath: [], shown: beneath, lastsSeconds: 25 },
        { use: 'automatic', titles: [null, 'Dusk'] },
      )?.edited?.chapters.map((chapter) => chapter.title),
    ).toEqual(['Chapter 1', 'Dusk']);
  });

  it('refuses titles that are not one for each chapter', () => {
    expect(editsWith(untouched, { use: 'files', titles: ['One'] })).toBeNull();
  });
});
