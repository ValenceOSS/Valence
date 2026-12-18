import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('opens on the progress page with the site around it', async () => {
    window.location.hash = '';
    render(<App />);
    expect((await screen.findAllByRole('navigation')).length).toBeGreaterThan(0);
  });

  it('opens the page in the address', async () => {
    window.location.hash = '#/button';
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'API reference' })).toBeInTheDocument();
  });
});
