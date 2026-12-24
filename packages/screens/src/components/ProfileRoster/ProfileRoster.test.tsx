import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PROFILE_COLOURS } from '@ValenceContracts/schemas/ViewerProfile';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { ProfileRoster } from './ProfileRoster';

const OWNER = aViewerProfile({ id: 'dan', name: 'Dan', hasPin: true });
const KID = aViewerProfile({ id: 'kid', name: 'Kid', isOwner: false, mayRequest: false });

describe('ProfileRoster', () => {
  it('says what sets each profile apart in a line under its name', () => {
    render(<ProfileRoster profiles={[OWNER, KID]} onAdd={vi.fn()} />);

    expect(screen.getByText('Adult · Owner · PIN')).toBeInTheDocument();
    expect(screen.getByText('Adult · No requests')).toBeInTheDocument();
  });

  it('says an ordinary profile is an adult, and nothing more', () => {
    render(
      <ProfileRoster
        profiles={[aViewerProfile({ id: 'sam', name: 'Sam', isOwner: false, mayRequest: true })]}
        onAdd={vi.fn()}
      />,
    );

    expect(screen.getByText('Adult')).toBeInTheDocument();
  });

  it('marks a profile that needs a PIN before it can be used', () => {
    render(
      <ProfileRoster
        profiles={[
          OWNER,
          aViewerProfile({ id: 'sam', name: 'Sam', isOwner: false, needsAPin: true }),
        ]}
        onAdd={vi.fn()}
      />,
    );

    expect(screen.getAllByText('PIN setup required')).toHaveLength(1);
    expect(screen.getByText('PIN setup required')).toHaveClass('text-warning-ink');
    expect(screen.getByText('Adult · Owner · PIN')).toBeInTheDocument();
  });

  it('says a kids’ profile is a child, and every other an adult', () => {
    render(
      <ProfileRoster
        profiles={[
          OWNER,
          aViewerProfile({ id: 'kiddo', name: 'Kiddo', isOwner: false, isKids: true }),
        ]}
        onAdd={vi.fn()}
      />,
    );

    expect(screen.getByText('Child')).toBeInTheDocument();
    expect(screen.getByText('Adult · Owner · PIN')).toBeInTheDocument();
  });

  it('draws what may be done to each profile at the end of its row', () => {
    render(
      <ProfileRoster
        profiles={[OWNER, KID]}
        menuFor={(profile) => <span>{`menu for ${profile.name}`}</span>}
        onAdd={vi.fn()}
      />,
    );

    expect(screen.getByText('menu for Kid')).toBeInTheDocument();
  });

  it('offers a button to add somebody, and nothing to fill in until it is pressed', () => {
    render(<ProfileRoster profiles={[OWNER]} mayMakeKids onAdd={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Add a profile' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Add a profile' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Age group' })).not.toBeInTheDocument();
  });

  it('opens a name to fill in, ready to type, and puts it away again on Cancel', async () => {
    render(<ProfileRoster profiles={[OWNER]} onAdd={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Add a profile' }));

    expect(screen.getByRole('textbox', { name: 'Add a profile' })).toHaveFocus();

    await userEvent.type(screen.getByRole('textbox', { name: 'Add a profile' }), 'Sam', {
      delay: null,
    });
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add a profile' }));

    expect(screen.getByRole('textbox', { name: 'Add a profile' })).toHaveValue('');
  });

  it('adds somebody in the next colour along, and goes back to the button once added', async () => {
    const onAdd = vi.fn(() => Promise.resolve(true));

    render(<ProfileRoster profiles={[OWNER]} onAdd={onAdd} />);

    await userEvent.click(screen.getByRole('button', { name: 'Add a profile' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Add a profile' }), '  Sam  ', {
      delay: null,
    });
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(onAdd).toHaveBeenCalledWith('Sam', PROFILE_COLOURS[1], false);
    expect(await screen.findByRole('button', { name: 'Add a profile' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Add a profile' })).not.toBeInTheDocument();
  });

  it('gives the focus back to the button once the name is put away on Cancel', async () => {
    render(<ProfileRoster profiles={[OWNER]} onAdd={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Add a profile' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add a profile' })).toHaveFocus();
    });
  });

  it('gives the focus back to the button once somebody is added', async () => {
    render(<ProfileRoster profiles={[OWNER]} onAdd={vi.fn(() => Promise.resolve(true))} />);

    await userEvent.click(screen.getByRole('button', { name: 'Add a profile' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Add a profile' }), 'Sam', {
      delay: null,
    });
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add a profile' })).toHaveFocus();
    });
  });

  it('offers no kids’ profile unless the caller can make one', async () => {
    render(<ProfileRoster profiles={[OWNER]} onAdd={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Add a profile' }));

    expect(screen.queryByRole('group', { name: 'Age group' })).not.toBeInTheDocument();
  });

  it('adds a kids’ profile where asked, and starts the next one as an ordinary profile', async () => {
    const onAdd = vi.fn(() => Promise.resolve(true));

    render(<ProfileRoster profiles={[OWNER]} mayMakeKids onAdd={onAdd} />);

    await userEvent.click(screen.getByRole('button', { name: 'Add a profile' }));

    expect(screen.getByRole('button', { name: 'Adult' })).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByRole('button', { name: 'Child' }));

    expect(screen.getByRole('button', { name: 'Child' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.type(screen.getByRole('textbox', { name: 'Add a profile' }), 'Sam', {
      delay: null,
    });
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(onAdd).toHaveBeenCalledWith('Sam', PROFILE_COLOURS[1], true);

    await userEvent.click(await screen.findByRole('button', { name: 'Add a profile' }));

    expect(screen.getByRole('button', { name: 'Adult' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps the name where it could not be added', async () => {
    render(<ProfileRoster profiles={[OWNER]} onAdd={() => Promise.resolve(false)} />);

    await userEvent.click(screen.getByRole('button', { name: 'Add a profile' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Add a profile' }), 'Sam', {
      delay: null,
    });
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add' })).toBeEnabled();
    });
    expect(screen.getByRole('textbox', { name: 'Add a profile' })).toHaveValue('Sam');
  });

  it('says the account is full rather than offering to add a seventh', () => {
    const six = Array.from({ length: 6 }, (_, at) =>
      aViewerProfile({ id: `p${at.toString()}`, name: `P${at.toString()}`, isOwner: at === 0 }),
    );

    render(<ProfileRoster profiles={six} onAdd={vi.fn()} />);

    expect(screen.getByText('An account can hold 6 profiles.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add' })).not.toBeInTheDocument();
  });
});
