import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { RichTextField } from '@ValenceUI/RichTextField';

const Harness = ({ start }: { start: string }) => {
  const [value, setValue] = useState(start);

  return (
    <>
      <RichTextField label="Message" value={value} onValueChange={setValue} limit={500} />
      <output aria-label="Written">{value}</output>
    </>
  );
};

const opening = async (start: string) => {
  const user = userEvent.setup({ delay: null });

  render(<Harness start={start} />);
  await user.click(screen.getByRole('textbox', { name: 'Message' }));
  await user.keyboard('{Control>}a{/Control}');
  await user.click(screen.getByRole('button', { name: 'Add a link' }));

  return user;
};

describe('LinkPanel', () => {
  it('links the chosen words to the address typed, giving it https:// where it has none', async () => {
    const user = await opening('the docs');

    await user.type(screen.getByLabelText('Link address'), 'example.org/a{Enter}');

    expect(screen.getByRole('status', { name: 'Written' })).toHaveTextContent(
      '[the docs](https://example.org/a)',
    );
  });

  it("gives https:// to an address that starts with a server's name and port", async () => {
    const user = await opening('the server');

    await user.type(screen.getByLabelText('Link address'), 'localhost:8096/web{Enter}');

    expect(screen.getByRole('status', { name: 'Written' })).toHaveTextContent(
      '[the server](https://localhost:8096/web)',
    );
  });

  it("gives https:// to a server's name with a dot in it and a port", async () => {
    const user = await opening('the server');

    await user.type(screen.getByLabelText('Link address'), 'example.org:8443/a{Enter}');

    expect(screen.getByRole('status', { name: 'Written' })).toHaveTextContent(
      '[the server](https://example.org:8443/a)',
    );
  });

  it('adds nothing until what is typed is a web page, and says why', async () => {
    const user = await opening('the docs');

    await user.type(screen.getByLabelText('Link address'), 'javascript:alert(1)');

    expect(screen.getByRole('button', { name: 'Add link' })).toBeDisabled();
    expect(screen.getByText(/That isn’t a web address/u)).toBeInTheDocument();
  });

  it('takes a scheme followed by a number as that scheme, never as a server and port', async () => {
    const user = await opening('the docs');

    await user.type(screen.getByLabelText('Link address'), 'javascript:1');

    expect(screen.getByRole('button', { name: 'Add link' })).toBeDisabled();
    expect(screen.getByText(/That isn’t a web address/u)).toBeInTheDocument();
  });

  it('opens on where linked words go, to change it or remove the link', async () => {
    const user = await opening('[the docs](https://example.org/a)');

    expect(screen.getByLabelText('Link address')).toHaveValue('https://example.org/a');

    await user.click(screen.getByRole('button', { name: 'Remove link' }));

    expect(screen.getByRole('status', { name: 'Written' })).toHaveTextContent(/^the docs$/u);
  });
});
