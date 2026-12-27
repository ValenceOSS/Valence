import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { FilterMenuPage } from './FilterMenuPage';

describe('FilterMenuPage', () => {
  it('shows the filters that are on, and takes one off', async () => {
    render(<FilterMenuPage />);
    expect(screen.getByRole('button', { name: 'Filter films, 2 on' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Genre: Science Fiction' }));
    expect(screen.getByRole('button', { name: 'Filter films, 1 on' })).toBeInTheDocument();
  });

  it('has a display name', () => {
    expect(FilterMenuPage.displayName).toBe('FilterMenuPage');
  });
});
