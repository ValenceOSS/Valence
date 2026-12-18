import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ButtonMenu } from './ButtonMenu';

describe('ButtonMenu', () => {
  it('draws what it holds as it is', () => {
    render(<ButtonMenu>Rename</ButtonMenu>);
    expect(screen.getByText('Rename')).toBeInTheDocument();
  });
});
