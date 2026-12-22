import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { aPersonOnScreen } from '@ValenceClient/testing/aPersonOnScreen';
import { describe, expect, it, vi } from 'vitest';
import { OnScreenPerson } from './OnScreenPerson';

const PERSON = aPersonOnScreen(7, { name: 'Mara Quill', role: 'The Keeper' });

describe('OnScreenPerson', () => {
  it('names them and who they play, and opens their page', async () => {
    const onOpen = vi.fn();

    render(<OnScreenPerson person={PERSON} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole('button', { name: /Mara Quill.*The Keeper/ }));

    expect(onOpen).toHaveBeenCalledWith(7);
  });
});
