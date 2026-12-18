import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BreadcrumbsItem } from './BreadcrumbsItem';

describe('BreadcrumbsItem', () => {
  it('is plain text where you are', () => {
    render(<BreadcrumbsItem crumb={{ value: 'heat', label: 'Heat' }} here size="sm" />);
    expect(screen.getByText('Heat').parentElement).toHaveAttribute('aria-current', 'page');
  });

  it('is a button without an address', async () => {
    const onNavigate = vi.fn();
    render(
      <BreadcrumbsItem
        crumb={{ value: 'films', label: 'Films' }}
        here={false}
        size="sm"
        onNavigate={onNavigate}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Films' }));
    expect(onNavigate).toHaveBeenCalledWith('films');
  });

  it('is a link with one', () => {
    render(
      <BreadcrumbsItem
        crumb={{ value: 'films', label: 'Films', href: '/films' }}
        here={false}
        size="sm"
      />,
    );
    expect(screen.getByRole('link', { name: 'Films' })).toHaveAttribute('href', '/films');
  });
});
