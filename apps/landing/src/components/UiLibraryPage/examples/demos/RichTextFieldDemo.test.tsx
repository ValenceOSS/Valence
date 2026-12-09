import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { RichTextFieldDemo } from './RichTextFieldDemo';

describe('RichTextFieldDemo', () => {
  it('shows the message as it is sent, marks and all, and keeps it up to date', async () => {
    const user = userEvent.setup({ delay: null });

    render(<RichTextFieldDemo />);

    const sent = screen.getByLabelText('Sent as');

    expect(sent).toHaveTextContent('The server restarts at **midnight** for an update.');

    await user.click(screen.getByRole('textbox', { name: 'Announcement' }));
    await user.keyboard('{Control>}a{/Control}Back soon');

    expect(sent).toHaveTextContent(/^Back soon$/u);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RichTextFieldDemo.displayName).toBe('RichTextFieldDemo');
  });
});
