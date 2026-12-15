import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountGlow } from './AccountGlow';

const isDark = vi.hoisted(() => vi.fn(() => true));

vi.mock('@ValenceScreens/library/useIsDarkPage', () => ({ useIsDarkPage: isDark }));

const COLOUR = '#8b5cf6';

/**
 * The layer the colour falls from.
 *
 * @returns Its style.
 */
const theColourLayer = () =>
  screen.getByTestId('account-glow').firstElementChild?.getAttribute('style') ?? '';

beforeEach(() => {
  isDark.mockReturnValue(true);
});

describe('AccountGlow', () => {
  it('lights the list in the colour it is given, strongly on a dark page', () => {
    render(<AccountGlow colour={COLOUR} />);

    const style = theColourLayer();

    expect(style).toContain('rgb(139, 92, 246) 95%');
    expect(style).not.toContain('rgb(139, 92, 246) 60%');
  });

  it('lights it more softly on a light page', () => {
    isDark.mockReturnValue(false);

    render(<AccountGlow colour={COLOUR} />);

    expect(theColourLayer()).toContain('rgb(139, 92, 246) 60%');
  });

  it('draws nothing until it knows the colour', () => {
    render(<AccountGlow colour={null} />);

    expect(screen.queryByTestId('account-glow')).not.toBeInTheDocument();
  });

  it('is hidden from screen readers, being only light', () => {
    render(<AccountGlow colour={COLOUR} />);

    expect(screen.getByTestId('account-glow')).toHaveAttribute('aria-hidden', 'true');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountGlow.displayName).toBe('AccountGlow');
  });
});
