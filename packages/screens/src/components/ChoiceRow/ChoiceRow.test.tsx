import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChoiceRow } from './ChoiceRow';

describe('ChoiceRow', () => {
  it('says what it is and what it is for, and goes on with it when chosen', async () => {
    const onChoose = vi.fn();

    render(<ChoiceRow label="Films" about="Feature films." lead={null} onChoose={onChoose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Films' }));

    expect(screen.getByText('Feature films.')).toBeInTheDocument();
    expect(onChoose).toHaveBeenCalled();
  });

  it('cannot be chosen where it is greyed out', () => {
    render(
      <ChoiceRow label="Films" about="Needs a key." lead={null} onChoose={vi.fn()} isDisabled />,
    );

    expect(screen.getByRole('button', { name: 'Films' })).toBeDisabled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ChoiceRow.displayName).toBe('ChoiceRow');
  });
});
