import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SetupCard } from '@ValenceLabs/screens/admin/SetupCard';

describe('SetupCard', () => {
  it('marks what is done and starts at the first step that is not', () => {
    render(<SetupCard done={['library']} />);
    expect(screen.getByLabelText('Done')).toBeInTheDocument();
    expect(screen.getByText('Start here')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Get a free key' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Scan all libraries' })).toBeDisabled();
  });

  it('has nothing left to start once every step is done', () => {
    render(<SetupCard done={['library', 'key', 'scan']} />);
    expect(screen.queryByText('Start here')).not.toBeInTheDocument();
    expect(screen.getAllByLabelText('Done')).toHaveLength(3);
  });
});
