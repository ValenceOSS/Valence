import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ListHeading } from './ListHeading';

describe('ListHeading', () => {
  it('says what the card is about', () => {
    render(<ListHeading>Read 2 minutes ago</ListHeading>);
    expect(screen.getByText('Read 2 minutes ago')).toBeInTheDocument();
  });
});
