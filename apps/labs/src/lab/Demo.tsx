import { Check, Copy, SquareArrowUpRight, Fullscreen, Link as LinkIcon, MoreHorizontal, RotateCcw } from '@keyline-icons/react';
import { useState, type ReactNode } from 'react';
import { Button } from '../ui/Button/Button';
import { ButtonMenu } from '../ui/Button/ButtonMenu';
import { Card } from '../ui/Card/Card';
import { Dialog } from '../ui/Dialog/Dialog';
import { DialogContent } from '../ui/Dialog/DialogContent';
import { DialogHeader } from '../ui/Dialog/DialogHeader';
import { DialogTitle } from '../ui/Dialog/DialogTitle';
import { DropdownItem } from '../ui/Dropdown/DropdownItem';
import { highlight } from './highlight';
import '../styles/demo.css';

const FOLDED = 4;
const REPO = 'https://github.com/ValenceOSS/Valence/blob/main/apps/labs/src/pages/';

const slugOf = (words: string) => words.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const pageOf = () => window.location.hash.replace(/^#\/?/, '').split('#')[0] || 'progress';

const fileOf = (page: string) => `${page.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('')}Page.tsx`;

const Demo = ({ title, children, wide, art, code }: { title: string; children: ReactNode; wide?: boolean; art?: boolean; code?: string }) => {
  const [round, setRound] = useState(0);
  const [open, setOpen] = useState(false);
  const [whole, setWhole] = useState(false);
  const [copied, setCopied] = useState(false);
  const anchor = `${pageOf()}--${slugOf(title)}`;
  const lines = code === undefined ? 0 : code.split('\n').length;
  const shown = code === undefined ? '' : open ? code : code.split('\n').slice(0, FOLDED).join('\n');
  const copy = () => {
    if (code === undefined) return;
    void navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    });
  };
  const preview = <div className="demo-body" data-art={art ? '' : undefined} key={round}>{children}</div>;
  const actions = (
    <>
      {code !== undefined && lines > FOLDED ? <Button variant="secondary" size="sm" onClick={() => setOpen(!open)}>{open ? 'Collapse code' : 'Expand code'}</Button> : null}
      {code === undefined ? null : <Button variant="ghost" size="sm" icon={copied ? Check : Copy} label={copied ? 'Copied' : 'Copy code'} onClick={copy} />}
      <Button variant="ghost" size="sm" icon={Fullscreen} label="View full screen" onClick={() => setWhole(true)} />
      <Button variant="ghost" size="sm" icon={RotateCcw} label="Reset demo" onClick={() => setRound(round + 1)} />
      <Button variant="ghost" size="sm" icon={MoreHorizontal} label="More">
        <ButtonMenu>
          <DropdownItem icon={LinkIcon} onClick={() => void navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#/${pageOf()}#${anchor}`)}>Copy link to this example</DropdownItem>
          <DropdownItem icon={SquareArrowUpRight} href={`${REPO}${fileOf(pageOf())}`}>View source on GitHub</DropdownItem>
        </ButtonMenu>
      </Button>
    </>
  );
  return (
    <div className="demo" id={anchor} data-wide={wide ? '' : undefined}>
      <Card look="shell" title={title} actions={actions} padding="none">
        <div className="demo-stage">{whole ? null : preview}</div>
        {code === undefined ? null : (
          <pre className="demo-code" dir="ltr" data-folded={!open && lines > FOLDED ? '' : undefined}><code>{highlight(shown)}</code></pre>
        )}
      </Card>
      <Dialog open={whole} onOpenChange={setWhole} size="stage" label={title}>
        <DialogHeader close closeLabel="Close">
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <DialogContent>{whole ? <div className="demo-whole">{preview}</div> : null}</DialogContent>
      </Dialog>
    </div>
  );
};

const Row = ({ children }: { children: ReactNode }) => <div className="row">{children}</div>;

const Section = ({ title, children, note }: { title: string; note?: ReactNode; children: ReactNode }) => (
  <section className="lab-section">
    <h2>{title}</h2>
    {note ? <p className="note">{note}</p> : null}
    <div className="demos">{children}</div>
  </section>
);

export { Demo, Row, Section };
