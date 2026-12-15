import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CardStatus } from './CardStatus';

describe('CardStatus', () => {
  it('says where the thing stands in words', () => {
    render(<CardStatus status={{ label: 'Downloading', tone: 'busy' }} />);

    expect(screen.getByText('Downloading')).toBeInTheDocument();
  });

  it('is only its mark where asked, its words read out in its place', () => {
    render(
      <CardStatus status={{ label: 'Available · 6 of 10', tone: 'success', isIconOnly: true }} />,
    );

    expect(screen.getByRole('img', { name: 'Available · 6 of 10' })).toBeInTheDocument();
    expect(screen.queryByText(/Available/)).not.toBeInTheDocument();
  });

  it('shows a count beside its mark where it has one', () => {
    render(
      <CardStatus
        status={{ label: 'Available · 1 of 9', tone: 'success', isIconOnly: true, count: '1 / 9' }}
      />,
    );

    expect(screen.getByRole('img', { name: 'Available · 1 of 9' })).toHaveTextContent('1 / 9');
  });
});
