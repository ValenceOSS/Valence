import { describe, expect, it } from 'vitest';
import { listTitleStyles } from './listTitleStyles';

describe('listTitleStyles', () => {
  it('puts a dot after the title of a marked row', () => {
    expect(listTitleStyles()).toContain("group-data-marked/row:after:content-['']");
  });
});
