import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FormActions } from './FormActions';

describe('FormActions', () => {
  it('holds the buttons that finish a form', () => {
    render(
      <FormActions>
        <button type="submit">Send</button>
      </FormActions>,
    );
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
  });
});
