import { render, userEvent } from '@testing-library/react-native';
import { AHistoryCard } from './AHistoryCard';

const card = (overrides: Partial<Parameters<typeof AHistoryCard>[0]> = {}) => ({
  name: 'The Paper',
  under: 'The Pilot',
  said: 'Yesterday · 21:55 watched',
  artwork: null,
  fraction: 0.4,
  action: 'Resume',
  onAction: jest.fn(),
  onForget: jest.fn(),
  ...overrides,
});

describe('AHistoryCard', () => {
  it('says what it is, the episode, and when it was watched', async () => {
    const drawn = await render(<AHistoryCard {...card()} />);

    expect(drawn.getByText('The Paper')).toBeTruthy();
    expect(drawn.getByText('The Pilot')).toBeTruthy();
    expect(drawn.getByText('Yesterday · 21:55 watched')).toBeTruthy();
  });

  it('carries on with it from its button', async () => {
    const onAction = jest.fn();
    const drawn = await render(<AHistoryCard {...card({ onAction })} />);

    await userEvent.press(drawn.getByText('Resume'));

    expect(onAction).toHaveBeenCalled();
  });

  it('forgets it from the bin beside the button', async () => {
    const onForget = jest.fn();
    const drawn = await render(<AHistoryCard {...card({ onForget })} />);

    await userEvent.press(drawn.getByLabelText('Remove The Paper'));

    expect(onForget).toHaveBeenCalled();
  });

  it('leaves out the episode line for a film', async () => {
    const drawn = await render(<AHistoryCard {...card({ under: null })} />);

    expect(drawn.queryByText('The Pilot')).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AHistoryCard.displayName).toBe('AHistoryCard');
  });
});
