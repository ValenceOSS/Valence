import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { OriginList } from '@ValenceScreens/components/OriginList/OriginList';
import type { OriginListProps } from '@ValenceScreens/components/OriginList/OriginList.types';

const HERE = 'http://192.168.1.40:8420';

const PUBLIC = 'https://valence.example.com';

const NOT_AN_ADDRESS = 'Each origin must be a full URL, such as http://192.168.1.40:8420.';

type HeldProps = Omit<OriginListProps, 'origins' | 'onOriginsChange'> & {
  origins?: string[];
  onOriginsChange?: (origins: string[]) => void;
};

const Held = ({ origins: start = [HERE], onOriginsChange, ...rest }: HeldProps) => {
  const [origins, setOrigins] = useState(start);

  return (
    <OriginList
      origins={origins}
      onOriginsChange={(next) => {
        setOrigins(next);
        onOriginsChange?.(next);
      }}
      {...rest}
    />
  );
};

describe('OriginList', () => {
  it('lists the addresses, marking the one this browser came in on', () => {
    render(<Held browserOrigin={HERE} />);

    expect(screen.getByDisplayValue(HERE)).toBeInTheDocument();
    expect(screen.getByText('This browser')).toBeInTheDocument();
  });

  it('offers the suggested addresses not already listed, and adds one when chosen', async () => {
    render(<Held suggestedOrigins={[HERE, 'http://192.168.1.40:5173']} />);

    expect(screen.queryByRole('button', { name: HERE })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'http://192.168.1.40:5173' }));

    expect(screen.getByDisplayValue('http://192.168.1.40:5173')).toBeInTheDocument();
    expect(screen.queryByText('Suggested:')).not.toBeInTheDocument();
  });

  it('removes an address, and says when none are left', async () => {
    render(<Held />);

    await userEvent.click(screen.getByRole('button', { name: `Remove ${HERE}` }));

    expect(screen.getByText('Enter at least one origin.')).toBeInTheDocument();
  });

  const typeANewAddress = async (typed: string) => {
    await userEvent.click(screen.getByRole('button', { name: 'Add another address' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Add another address' }), typed, {
      delay: null,
    });
  };

  it('adds a typed address as the origin a browser sends', async () => {
    render(<Held />);

    await typeANewAddress(`${PUBLIC}/home{Enter}`);

    expect(screen.getByDisplayValue(PUBLIC)).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Add another address' })).not.toBeInTheDocument();
  });

  it('does not list an address twice', async () => {
    render(<Held />);

    await typeANewAddress(`${HERE}/{Enter}`);

    expect(screen.getAllByRole('button', { name: `Remove ${HERE}` })).toHaveLength(1);
  });

  it('says what is wrong with something that is not an address, until it is changed', async () => {
    render(<Held />);

    await typeANewAddress('valence.local{Enter}');

    expect(screen.getByText(NOT_AN_ADDRESS)).toBeInTheDocument();

    await userEvent.type(screen.getByRole('textbox', { name: 'Add another address' }), 'x', {
      delay: null,
    });

    expect(screen.queryByText(NOT_AN_ADDRESS)).not.toBeInTheDocument();
  });

  it('lists what the environment names first, and offers no way to remove it', () => {
    render(<Held configuredOrigins={[PUBLIC]} />);

    const named = screen.getByText(PUBLIC);

    expect(named.compareDocumentPosition(screen.getByDisplayValue(HERE))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(
      screen.getByRole('img', {
        name: 'Set in the server’s environment, so it can’t be removed here',
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: `Remove ${PUBLIC}` })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: `Remove ${HERE}` })).toBeInTheDocument();
  });

  it('lists an address once where the environment names it too', () => {
    render(<Held origins={[PUBLIC, HERE]} configuredOrigins={[PUBLIC]} />);

    expect(screen.getAllByText(PUBLIC)).toHaveLength(1);
  });

  it('does not add an address the environment already names', async () => {
    const onOriginsChange = vi.fn();

    render(<Held configuredOrigins={[PUBLIC]} onOriginsChange={onOriginsChange} />);

    await typeANewAddress(`${PUBLIC}{Enter}`);

    expect(onOriginsChange).not.toHaveBeenCalled();
  });

  it('changes an address in place once it is left', async () => {
    const onOriginsChange = vi.fn();

    render(<Held onOriginsChange={onOriginsChange} />);

    const address = screen.getByDisplayValue(HERE);

    await userEvent.clear(address);
    await userEvent.type(address, `${PUBLIC}{Enter}`, { delay: null });

    expect(onOriginsChange).toHaveBeenLastCalledWith([PUBLIC]);
    expect(screen.getByDisplayValue(PUBLIC)).toBeInTheDocument();
  });

  it('says what is wrong with an address changed into something that is not one', async () => {
    render(<Held />);

    const address = screen.getByDisplayValue(HERE);

    await userEvent.clear(address);
    await userEvent.type(address, 'valence.local{Enter}', { delay: null });

    expect(screen.getByText(NOT_AN_ADDRESS)).toBeInTheDocument();
  });
});
