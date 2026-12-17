import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Trace } from './Trace';

const steps = [
  { id: 'probe', label: 'Read the file', status: 'done' as const },
  { id: 'encode', label: 'Encode', status: 'failed' as const, detail: 'Out of disk space' },
];

describe('Trace', () => {
  it('lists each step with how it went', () => {
    render(<Trace label="Transcode" steps={steps} />);
    expect(screen.getByRole('list', { name: 'Transcode' })).toHaveTextContent('Read the file');
    expect(screen.getByText(/Failed/u)).toBeInTheDocument();
  });

  it('opens a step onto its detail', async () => {
    render(<Trace label="Transcode" steps={steps} />);
    await userEvent.click(screen.getByRole('button', { name: /Encode/u }));
    expect(screen.getByText('Out of disk space')).toBeVisible();
  });
});
