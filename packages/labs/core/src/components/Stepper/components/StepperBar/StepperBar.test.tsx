import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StepperBar } from './StepperBar';

const steps = [
  { value: 'kind', label: 'Kind' },
  { value: 'folders', label: 'Folders' },
  { value: 'name', label: 'Name' },
];

describe('StepperBar', () => {
  it('draws a segment for each step, hidden from readers', () => {
    const { container } = render(
      <StepperBar steps={steps} at={1} stepText={(n, total) => `${n}/${total}`} />,
    );
    const segments = container.querySelector('[aria-hidden="true"]');
    expect(segments).toHaveAttribute('aria-hidden', 'true');
    expect(segments?.children).toHaveLength(3);
    expect(screen.getByText('2/3')).toBeInTheDocument();
  });
});
