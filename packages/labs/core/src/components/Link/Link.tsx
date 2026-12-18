import { ArrowUpRight } from '@keyline-icons/react';
import type { LinkProps } from './Link.types';
import { isElsewhere } from './isElsewhere';
import { isPlainClick } from './isPlainClick';
import './link.css';

/** A link to another page or site, opening other sites in a new tab and handing plain clicks to the app's own navigation. */
const Link = ({
  href,
  children,
  look = 'text',
  onNavigate,
  current = false,
  opensHere = false,
  download,
  label,
  newTabText = '(opens in a new tab)',
  className,
  onClick,
  ...rest
}: LinkProps) => {
  const away = !opensHere && download === undefined && isElsewhere(href);
  return (
    <a
      {...rest}
      href={href}
      className={['v-link', className].filter(Boolean).join(' ')}
      data-look={look}
      data-text={typeof children === 'string' ? children : undefined}
      aria-label={label ?? rest['aria-label']}
      aria-current={current ? 'page' : undefined}
      {...(away ? { target: '_blank', rel: 'noopener noreferrer', 'data-away': '' } : {})}
      {...(download === undefined ? {} : { download: download === true ? '' : download })}
      onClick={(event) => {
        onClick?.(event);
        if (!away && onNavigate !== undefined && isPlainClick(event)) {
          event.preventDefault();
          onNavigate();
        }
      }}
    >
      {children}
      {away && look !== 'bare' ? (
        <>
          <ArrowUpRight className="v-link-away" aria-hidden="true" />
          {label === undefined ? <span className="sr-only">{` ${newTabText}`}</span> : null}
        </>
      ) : null}
    </a>
  );
};
Link.displayName = 'Link';

export { Link };
