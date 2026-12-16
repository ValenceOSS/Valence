import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ActionMenu } from '@ValenceUI/ActionMenu';

const faceOf = (name: string) =>
  within(screen.getByRole('menuitem', { name })).getByTestId('menu-tile-face');

const drawAndOpen = async (onChoose = vi.fn(), names = ['Sam', 'Alex', 'Kim', 'Jo']) => {
  const user = userEvent.setup({ pointerEventsCheck: 0 });

  render(
    <ActionMenu
      label="Account"
      trigger={<span aria-hidden>x</span>}
      groups={[
        {
          look: 'tiles',
          items: names.map((name) => ({
            id: name,
            label: name,
            isCurrent: name === 'Sam',
            onChoose: () => {
              onChoose(name);
            },
          })),
        },
      ]}
    />,
  );

  await user.click(screen.getByRole('button', { name: 'Account' }));
  await screen.findByRole('menuitem', { name: 'Sam' });

  return user;
};

describe('MenuTiles', () => {
  it('reads each tile by its name first, then what its face is marked with', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    render(
      <ActionMenu
        label="Account"
        trigger={<span aria-hidden>x</span>}
        groups={[
          {
            look: 'tiles',
            items: [
              {
                id: 'mia',
                label: 'Mia',
                icon: <span aria-label="Child profile" role="img" />,
                onChoose: vi.fn(),
              },
            ],
          },
        ]}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Account' }));

    expect(
      await screen.findByRole('menuitem', { name: /^Mia\s?Child profile$/u }),
    ).toBeInTheDocument();
  });

  it('stands the face in force a little larger, and no other', async () => {
    await drawAndOpen();

    expect(faceOf('Sam').style.scale).toBe('1.15');
    expect(faceOf('Alex').style.scale).toBe('1');
    expect(faceOf('Kim').style.scale).toBe('1');
  });

  it('hands the growth to whichever face is pointed at, and back once none is', async () => {
    const user = await drawAndOpen();

    await user.hover(screen.getByRole('menuitem', { name: 'Kim' }));

    expect(faceOf('Kim').style.scale).toBe('1.15');
    expect(faceOf('Kim')).toHaveClass('bg-on-scrim');
    expect(faceOf('Sam').style.scale).toBe('1');
    expect(faceOf('Sam')).toHaveClass('bg-on-scrim/15');
    expect(screen.getByRole('menuitem', { name: 'Kim' })).toHaveClass('text-text');
    expect(screen.getByRole('menuitem', { name: 'Sam' })).toHaveClass('text-text-muted');

    await user.unhover(screen.getByRole('menuitem', { name: 'Kim' }));

    expect(faceOf('Sam').style.scale).toBe('1.15');
  });

  it('marks the one in force and chooses the one pressed', async () => {
    const onChoose = vi.fn();
    const user = await drawAndOpen(onChoose);

    expect(screen.getByRole('menuitem', { name: 'Sam' })).toHaveAttribute('aria-current', 'true');

    await user.click(screen.getByRole('menuitem', { name: 'Jo' }));

    expect(onChoose).toHaveBeenCalledWith('Jo');
  });

  it('keeps four in view where there are more, leaving the rest to a sideways scroll', async () => {
    await drawAndOpen(vi.fn(), ['Sam', 'Alex', 'Kim', 'Jo', 'Lee', 'Max']);

    expect(screen.getByRole('menuitem', { name: 'Max' }).style.width).toBe('25%');
  });
});
