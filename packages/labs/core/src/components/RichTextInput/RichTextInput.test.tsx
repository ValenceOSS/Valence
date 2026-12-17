import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RichTextInput } from './RichTextInput';

describe('RichTextInput', () => {
  it('offers formatting beside a message box', () => {
    render(<RichTextInput aria-label="Message" limit={500} defaultValue="**Hi**" />);
    expect(screen.getByRole('toolbar', { name: 'Formatting' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo (⌘Z)' })).toBeInTheDocument();
  });
});
