import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Accordion } from './Accordion';

const items = [
  { value: 'what', title: 'What is Valence?', children: 'A media server.' },
  { value: 'cost', title: 'What does it cost?', children: 'Nothing.' },
];

describe('Accordion', () => {
  it('opens the question it starts on', () => {
    render(<Accordion items={items} defaultValue="what" />);
    expect(screen.getByRole('button', { name: 'What is Valence?' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('button', { name: 'What does it cost?' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('opens one question at a time', async () => {
    render(<Accordion items={items} defaultValue="what" />);
    await userEvent.click(screen.getByRole('button', { name: 'What does it cost?' }));
    expect(screen.getByRole('button', { name: 'What does it cost?' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('button', { name: 'What is Valence?' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByText('Nothing.')).toBeInTheDocument();
  });

  it('starts closed', () => {
    render(<Accordion items={items} />);
    expect(screen.getByRole('button', { name: 'What is Valence?' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });
});
