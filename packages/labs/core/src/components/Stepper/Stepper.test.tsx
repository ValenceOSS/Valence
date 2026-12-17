import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Stepper } from './Stepper';

const steps = [
  { value: 'kind', label: 'Kind' },
  { value: 'folders', label: 'Folders' },
  { value: 'name', label: 'Name' },
];

describe('Stepper', () => {
  it('lists the steps and marks the one you are on', () => {
    render(<Stepper label="Add a library" steps={steps} current="folders" shape="list" />);
    expect(screen.getByText('Folders').closest('[aria-current]')).toHaveAttribute(
      'aria-current',
      'step',
    );
  });

  it('says how far along you are as a bar', () => {
    render(
      <Stepper
        label="Add a library"
        steps={steps}
        current="folders"
        shape="bar"
        stepText={(n, total) => `Step ${n} of ${total}`}
      />,
    );
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument();
  });
});
