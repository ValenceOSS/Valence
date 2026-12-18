import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StepperList } from './StepperList';

const steps = [
  { value: 'kind', label: 'Kind' },
  { value: 'folders', label: 'Folders' },
  { value: 'name', label: 'Name' },
];

describe('StepperList', () => {
  it('ticks off the steps before the current one', () => {
    const { container } = render(<StepperList steps={steps} at={1} doneText="done" />);
    expect(screen.getByText('Folders').closest('li')).toHaveAttribute('aria-current', 'step');
    expect(container.querySelectorAll('.v-stepper-tick').length).toBeGreaterThan(0);
  });
});
