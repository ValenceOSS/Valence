import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TabNav } from './TabNav';

const items = [
  { value: 'home', label: 'Home', href: '/' },
  { value: 'films', label: 'Films', href: '/films' },
];

describe('TabNav', () => {
  it('links to each place and marks where you are', () => {
    render(<TabNav label="Main" items={items} value="films" onNavigate={() => undefined} />);
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Films' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
  });
});
