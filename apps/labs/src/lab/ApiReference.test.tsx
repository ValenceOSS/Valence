import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ApiReference } from './ApiReference';

describe('ApiReference', () => {
  it('lists the props of the components named', () => {
    render(<ApiReference of={['Badge']} />);
    expect(screen.getByRole('heading', { name: 'API reference' })).toBeInTheDocument();
    expect(screen.getAllByText('tone').length).toBeGreaterThan(0);
  });
});
