import { fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Link } from './Link';

describe('Link', () => {
  it('opens another site in a new tab, without handing it this page', () => {
    render(<Link href="https://docs.getvalence.app/install/requesting">How to fix this</Link>);

    const link = screen.getByRole('link', { name: 'How to fix this' });

    expect(link).toHaveAttribute('href', 'https://docs.getvalence.app/install/requesting');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('saves a file on this site under the name it is given, rather than opening it', () => {
    render(
      <Link href="/brand/valence-brand-kit.zip" downloadAs="Valence Brand Kit.zip">
        Download the brand kit
      </Link>,
    );

    const link = screen.getByRole('link', { name: 'Download the brand kit' });

    expect(link).toHaveAttribute('download', 'Valence Brand Kit.zip');
    expect(link).not.toHaveAttribute('target');
  });

  it('opens an address on this site where it is', () => {
    render(<Link href="/admin/requests">Requests</Link>);

    const link = screen.getByRole('link', { name: 'Requests' });

    expect(link).toHaveAttribute('href', '/admin/requests');
    expect(link).not.toHaveAttribute('target');
  });

  it('takes the caller’s own classes beside its look', () => {
    render(
      <Link href="/x" className="text-xs">
        X
      </Link>,
    );

    expect(screen.getByRole('link', { name: 'X' })).toHaveClass('text-xs', 'underline');
  });

  it('opens a whole address on this same site where it is', () => {
    render(<Link href={`${window.location.origin}/admin/requests`}>Requests</Link>);

    expect(screen.getByRole('link', { name: 'Requests' })).not.toHaveAttribute('target');
  });

  it('takes an address with no scheme of its own for another site where it names one', () => {
    render(<Link href="//docs.getvalence.app/install/requesting">The docs</Link>);

    expect(screen.getByRole('link', { name: 'The docs' })).toHaveAttribute('target', '_blank');
  });

  it('replaces this page with another site where it is asked to open there', () => {
    render(
      <Link href="https://getvalence.app/tour" opensHere>
        Product tour
      </Link>,
    );

    const link = screen.getByRole('link', { name: 'Product tour' });

    expect(link).toHaveAttribute('href', 'https://getvalence.app/tour');
    expect(link).not.toHaveAttribute('target');
  });

  it('says when it is clicked, whether it leaves the site or not', () => {
    const onClick = vi.fn();

    render(
      <>
        <Link href="https://getvalence.app" onClick={onClick}>
          Elsewhere
        </Link>
        <Link href="/here" onClick={onClick}>
          Here
        </Link>
      </>,
    );

    for (const name of ['Elsewhere', 'Here']) {
      screen.getByRole('link', { name }).addEventListener('click', (event) => {
        event.preventDefault();
      });
      fireEvent.click(screen.getByRole('link', { name }));
    }

    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('opens an address it cannot read where it is', () => {
    render(<Link href="http://[not an address">Broken</Link>);

    expect(screen.getByRole('link', { name: 'Broken' })).not.toHaveAttribute('target');
  });

  it('moves the page itself on a plain click, where it is given a way to', () => {
    const onNavigate = vi.fn();

    render(
      <Link href="/films?inspecting=a" onNavigate={onNavigate}>
        Arrival
      </Link>,
    );

    const plain = fireEvent.click(screen.getByRole('link', { name: 'Arrival' }));

    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(plain).toBe(false);
  });

  it('leaves a Cmd, Ctrl or middle click to the browser, to open a new tab', () => {
    const onNavigate = vi.fn();

    render(
      <Link href="/films?inspecting=a" onNavigate={onNavigate}>
        Arrival
      </Link>,
    );

    const link = screen.getByRole('link', { name: 'Arrival' });
    const leftToTheBrowser: boolean[] = [];
    const stayOnThisPage = (event: MouseEvent) => {
      leftToTheBrowser.push(!event.defaultPrevented);
      event.preventDefault();
    };

    document.addEventListener('click', stayOnThisPage);
    fireEvent.click(link, { metaKey: true });
    fireEvent.click(link, { ctrlKey: true });
    fireEvent.click(link, { button: 1 });
    document.removeEventListener('click', stayOnThisPage);

    expect(leftToTheBrowser).toEqual([true, true, true]);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('wears what it holds rather than an underline, where asked', () => {
    render(
      <Link href="/films" look="bare" label="Films">
        <span>card</span>
      </Link>,
    );

    expect(screen.getByRole('link', { name: 'Films' }).className).not.toContain('underline');
  });

  it('takes a whole web address as another site where there is no page, as on a server', () => {
    vi.stubGlobal('window', undefined);

    const markup = renderToStaticMarkup(
      <>
        <Link href="https://docs.getvalence.app/use/telemetry">What is sent</Link>
        <Link href="/about">About</Link>
      </>,
    );

    vi.unstubAllGlobals();

    expect(markup).toContain('href="https://docs.getvalence.app/use/telemetry" target="_blank"');
    expect(markup).not.toContain('href="/about" target');
  });

  it('is told when it takes focus and when it loses it', () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    render(
      <Link href="/about" onFocus={onFocus} onBlur={onBlur}>
        About
      </Link>,
    );

    const link = screen.getByRole('link', { name: 'About' });

    fireEvent.focus(link);
    fireEvent.blur(link);

    expect(onFocus).toHaveBeenCalledOnce();
    expect(onBlur).toHaveBeenCalledOnce();
  });
});
