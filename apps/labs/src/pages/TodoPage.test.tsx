import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TodoPage } from './TodoPage';

describe('TodoPage', () => {
  it('says what is still to come and what it replaces', () => {
    render(<TodoPage name="Menubar" replaces="MenuBar" status="todo" />);
    expect(screen.getByText(/Menubar/u)).toBeInTheDocument();
    expect(screen.getByText(/MenuBar/u)).toBeInTheDocument();
  });
});
