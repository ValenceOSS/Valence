import {
  Check,
  Copy,
  SquareArrowUpRight,
  Link as LinkIcon,
  MoreHorizontal,
  RotateCcw,
} from '@keyline-icons/react';
import { useState, type ReactNode } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { CodeBlock } from '@ValenceLabs/core/components/CodeBlock/CodeBlock';
import '@ValenceLabsSite/styles/demo.css';
import { slugOf } from '@ValenceLabsSite/lab/slugOf';

const FOLDED = 4;

const REPO = 'https://github.com/ValenceOSS/Valence/blob/main/apps/labs/src/pages/';

const pageOf = () => window.location.hash.replace(/^#\/?/, '').split('#')[0] || 'progress';

const fileOf = (page: string) =>
  `${page
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('')}Page.tsx`;

const Demo = ({
  title,
  children,
  wide,
  flush,
  art,
  code,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean | undefined;
  flush?: boolean | undefined;
  art?: boolean | undefined;
  code?: string | undefined;
}) => {
  const [round, setRound] = useState(0);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const anchor = `${pageOf()}--example-${slugOf(title)}`;
  const lines = code === undefined ? 0 : code.split('\n').length;
  const copy = () => {
    if (code === undefined) return;
    void navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    });
  };
  const preview = (
    <div className="demo-body" data-art={art ? '' : undefined} key={round}>
      {children}
    </div>
  );
  const actions = (
    <>
      {code !== undefined && lines > FOLDED ? (
        <Button variant="secondary" size="sm" onClick={() => setOpen(!open)}>
          {open ? 'Collapse code' : 'Expand code'}
        </Button>
      ) : null}
      {code === undefined ? null : (
        <Button
          variant="ghost"
          size="sm"
          icon={copied ? Check : Copy}
          label={copied ? 'Copied' : 'Copy code'}
          onClick={copy}
        />
      )}
      <Button
        variant="ghost"
        size="sm"
        icon={RotateCcw}
        label="Reset example"
        onClick={() => setRound(round + 1)}
      />
      <Button variant="ghost" size="sm" icon={MoreHorizontal} label="More">
        <ButtonMenu>
          <DropdownItem
            icon={LinkIcon}
            onClick={() =>
              void navigator.clipboard.writeText(
                `${window.location.origin}${window.location.pathname}#/${pageOf()}#${anchor}`,
              )
            }
          >
            Copy link to this example
          </DropdownItem>
          <DropdownItem icon={SquareArrowUpRight} href={`${REPO}${fileOf(pageOf())}`}>
            View source on GitHub
          </DropdownItem>
        </ButtonMenu>
      </Button>
    </>
  );
  return (
    <div
      className="demo"
      id={anchor}
      data-wide={wide ? '' : undefined}
      data-flush={flush ? '' : undefined}
    >
      <Card look="shell" title={title} actions={actions} padding="none">
        <div className="demo-stage">{preview}</div>
        {code === undefined ? null : (
          <CodeBlock
            code={code}
            look="flush"
            copy={false}
            foldAt={FOLDED}
            open={open}
            label={`Code for ${title}`}
          />
        )}
      </Card>
    </div>
  );
};
Demo.displayName = 'Demo';

export { Demo };
