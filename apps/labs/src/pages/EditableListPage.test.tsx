import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { EditableListPage } from './EditableListPage';

describe('EditableListPage', () => {
  it('draws its sections', () => {
    render(<EditableListPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });

  it('adds a rule and takes one away', async () => {
    render(<EditableListPage />);
    const [rules] = screen.getAllByRole('group', { name: 'Rules' });
    const [add] = screen.getAllByRole('button', { name: 'Add a rule' });
    if (rules === undefined || add === undefined) return;
    await userEvent.click(add);
    expect(rules.querySelectorAll('li')).toHaveLength(3);
    const [remove] = screen.getAllByRole('button', { name: 'Remove this rule' });
    if (remove === undefined) return;
    await userEvent.click(remove);
    await waitFor(() => {
      expect(rules.querySelectorAll('li')).toHaveLength(2);
    });
  });
});
