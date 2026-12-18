import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Card } from './Card';

describe('Card', () => {
  it('is a part named by its heading', () => {
    render(<Card title="Storage">Two drives</Card>);
    expect(screen.getByRole('region', { name: 'Storage' })).toHaveTextContent('Two drives');
  });

  it('holds actions beside its heading', () => {
    render(
      <Card title="Storage" actions={<button type="button">Add drive</button>}>
        Two drives
      </Card>,
    );
    expect(screen.getByRole('button', { name: 'Add drive' })).toBeInTheDocument();
  });

  it('can be pressed as a whole', async () => {
    const onPress = vi.fn();
    render(
      <Card label="Open Heat" onPress={onPress}>
        Heat
      </Card>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Open Heat' }));
    expect(onPress).toHaveBeenCalledOnce();
  });
});
