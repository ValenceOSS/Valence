import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ScreenTitlePage } from './ScreenTitlePage';

describe('ScreenTitlePage', () => {
  it('opens a title over the home screen', async () => {
    render(<ScreenTitlePage />);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('toolbar', { name: 'More to do with this' })).toBeInTheDocument();
  });
});
