import { render, userEvent } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import type { Share } from '@ValenceContracts/schemas/Share';
import { AShareRow } from './AShareRow';

const NOW = Date.parse('2026-12-14T12:00:00.000Z');

const A_SHARE: Share = {
  id: '00000000-0000-4000-8000-00000000005a',
  kind: 'series',
  mediaId: null,
  seriesId: '00000000-0000-4000-8000-00000000005c',
  bookId: null,
  artworkMediaId: null,
  title: 'Severance',
  createdAt: '2026-12-01T10:00:00.000Z',
  expiresAt: null,
  viewCap: null,
  views: 0,
  isRevoked: false,
  episode: null,
  isSpent: false,
};

beforeEach(() => {
  installPlatform(aFakePlatform());
});

describe('AShareRow', () => {
  it('says what it opens, how it stands and offers to revoke it', async () => {
    const onWithdraw = jest.fn();
    const drawn = await render(<AShareRow share={A_SHARE} now={NOW} onWithdraw={onWithdraw} />);

    expect(drawn.getByText('Whole series')).toBeTruthy();
    expect(drawn.getByText(/Not opened yet/u)).toBeTruthy();
    expect(drawn.getByText('Live')).toBeTruthy();

    await userEvent.press(drawn.getByText('Revoke'));

    expect(onWithdraw).toHaveBeenCalledWith(A_SHARE);
  });

  it('leaves out what would end a link that has already ended', async () => {
    const drawn = await render(
      <AShareRow share={{ ...A_SHARE, isRevoked: true }} now={NOW} onWithdraw={jest.fn()} />,
    );

    expect(drawn.getByText('Revoked')).toBeTruthy();
    expect(drawn.queryByText('Until revoked')).toBeNull();
    expect(drawn.queryByText('Revoke')).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AShareRow.displayName).toBe('AShareRow');
  });
});
