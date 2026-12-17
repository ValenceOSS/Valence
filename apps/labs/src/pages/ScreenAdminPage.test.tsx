import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ScreenAdminPage } from './ScreenAdminPage';

describe('ScreenAdminPage', () => {
  it('draws the admin area with its search', () => {
    render(<ScreenAdminPage />);
    expect(screen.getByLabelText('Search the admin area')).toBeInTheDocument();
  });
});
