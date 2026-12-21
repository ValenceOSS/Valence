import { ACCOUNT_LAYOUT } from '@ValenceTv/screens/Account/ACCOUNT_LAYOUT';
import { tokens } from '@ValenceTv/theme/tokens';

describe('ACCOUNT_LAYOUT', () => {
  it('starts a page beside the list, a gap to its right', () => {
    expect(ACCOUNT_LAYOUT.listWidth).toBe(600);
    expect(ACCOUNT_LAYOUT.paneLeft).toBe(
      tokens.space.edge + ACCOUNT_LAYOUT.listWidth + tokens.space.xl,
    );
  });

  it('starts the list and the page a large gap below the bar, with room for a card to lift', () => {
    expect(ACCOUNT_LAYOUT.top).toBe(tokens.space.xl);
    expect(ACCOUNT_LAYOUT.room).toBe(tokens.space.lg);
  });
});
