import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Film } from '@keyline-icons/react';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('says why there is nothing and what to do', async () => {
    const onPress = vi.fn();
    render(
      <EmptyState
        icon={Film}
        title="No films yet"
        detail="Add a folder to start"
        action={{ label: 'Add folder', onPress }}
      />,
    );
    expect(screen.getByText('No films yet')).toBeInTheDocument();
    expect(screen.getByText('Add a folder to start')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add folder' }));
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('announces an empty state that is a failure', () => {
    render(<EmptyState icon={Film} title="Could not load films" tone="error" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load films');
  });
  it('offers a second way out and a footnote, at every size', async () => {
    const onPress = vi.fn();
    for (const size of ['compact', 'section', 'page'] as const) {
      const { unmount } = render(
        <EmptyState
          icon={Film}
          title="No films"
          size={size}
          footnote="Scans run nightly"
          action={{ label: 'Scan now', onPress, icon: Film, loading: true }}
          secondary={{ label: 'Add a folder', onPress }}
        />,
      );
      expect(screen.getByText('Scans run nightly')).toBeInTheDocument();
      unmount();
    }
    render(
      <EmptyState icon={Film} title="No films" secondary={{ label: 'Add a folder', onPress }} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Add a folder' }));
    expect(onPress).toHaveBeenCalledOnce();
  });
});
