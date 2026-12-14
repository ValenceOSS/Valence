import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AccountPageHead } from './AccountPageHead';

describe('AccountPageHead', () => {
  it('names the page, with what it holds under its name', () => {
    render(<AccountPageHead title="Security" detail="Password, passkeys and two-factor" />);

    expect(screen.getByRole('heading', { level: 2, name: 'Security' })).toBeInTheDocument();
    expect(screen.getByText('Password, passkeys and two-factor')).toBeInTheDocument();
  });

  it('shows only the name where it says enough', () => {
    const { container } = render(<AccountPageHead title="Discord" detail={null} />);

    expect(container.querySelector('p')).toBeNull();
  });

  it('offers no way back while the list is beside it', () => {
    render(<AccountPageHead title="Security" detail={null} />);

    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
  });

  it('goes back to the list where the page covers it', async () => {
    const onBack = vi.fn();

    render(<AccountPageHead title="Security" detail={null} onBack={onBack} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Back' }));

    expect(onBack).toHaveBeenCalledOnce();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountPageHead.displayName).toBe('AccountPageHead');
  });
});
