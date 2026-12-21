import { HISTORY_CARD_WIDTH } from '@ValenceTv/components/HistoryCard/HISTORY_CARD_WIDTH';

describe('HISTORY_CARD_WIDTH', () => {
  it('makes a history card wide enough for three across the screen', () => {
    expect(HISTORY_CARD_WIDTH).toBe(480);
  });
});
