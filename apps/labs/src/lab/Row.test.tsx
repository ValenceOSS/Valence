import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Row } from './Row';

describe('Row', () => {
  it('lays examples out side by side', () => {
    render(<Row>Example</Row>);
    expect(screen.getByText('Example')).toHaveClass('row');
  });
});
