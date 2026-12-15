import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageBody } from './PageBody';

describe('PageBody', () => {
  it('holds what it is given', () => {
    render(
      <PageBody>
        <p>Inside</p>
      </PageBody>,
    );

    expect(screen.getByText('Inside')).toBeInTheDocument();
  });
});
