import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CodeBlock } from './CodeBlock';

const code = Array.from({ length: 12 }, (_, i) => `const line${i} = ${i};`).join('\n');

describe('CodeBlock', () => {
  it('shows the code it is given', () => {
    render(<CodeBlock code="<Button>Save</Button>" label="Example" />);
    expect(screen.getByLabelText('Example')).toHaveTextContent('<Button>Save</Button>');
  });

  it('copies the code', async () => {
    const user = userEvent.setup();
    render(<CodeBlock code="pnpm dev" copy copyLabel="Copy" copiedLabel="Copied" />);
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    await expect(navigator.clipboard.readText()).resolves.toBe('pnpm dev');
  });

  it('folds long code down until opened', () => {
    const { container, rerender } = render(<CodeBlock code={code} foldAt={4} />);
    expect(container.firstElementChild).toHaveAttribute('data-folded', 'true');
    rerender(<CodeBlock code={code} foldAt={4} open />);
    expect(container.firstElementChild).not.toHaveAttribute('data-folded');
  });
});
