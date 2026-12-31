import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OnColourPage } from '@ValenceLabsSite/pages/OnColourPage';

describe('OnColourPage', () => {
  it('lays a setup step over a colour', () => {
    render(<OnColourPage />);

    expect(screen.getByRole('heading', { level: 2, name: 'OnColour' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Valence is served over HTTPS' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
  });
});
