import { ArrowUpRight } from "@keyline-icons/react";
import type { LinkProps } from "@ValenceLabs/core/components/Link/Link.types";
import { isElsewhere } from "@ValenceLabs/core/components/Link/isElsewhere";
import { isPlainClick } from "@ValenceLabs/core/components/Link/isPlainClick";
import { cn } from "@ValenceLabs/core/functions/cn";
import { linkStyles } from "@ValenceLabs/core/components/Link/linkStyles";

/** A link to another page or site, opening other sites in a new tab and handing plain clicks to the app's own navigation. */
const Link = ({
  href,
  children,
  look = "text",
  onNavigate,
  current = false,
  opensHere = false,
  download,
  label,
  newTabText = "(opens in a new tab)",
  className,
  onClick,
  ...rest
}: LinkProps) => {
  const away = !opensHere && download === undefined && isElsewhere(href);
  return (
    <a
      {...rest}
      href={href}
      className={cn(linkStyles({ look, current }), className)}
      data-look={look}
      data-text={typeof children === "string" ? children : undefined}
      aria-label={label ?? rest["aria-label"]}
      aria-current={current ? "page" : undefined}
      {...(away ? { target: "_blank", rel: "noopener noreferrer", "data-away": "" } : {})}
      {...(download === undefined ? {} : { download: download === true ? "" : download })}
      onClick={(event) => {
        onClick?.(event);
        if (!away && onNavigate !== undefined && isPlainClick(event)) {
          event.preventDefault();
          onNavigate();
        }
      }}
    >
      {children}
      {away && look !== "bare" ? (
        <>
          <ArrowUpRight
            className="ms-[0.02em] inline-block size-[1.05em] align-[-0.08em] opacity-60 transition-[translate,opacity] duration-[0.2s,0.15s] ease-[cubic-bezier(0.23,1,0.32,1),ease] rtl:[scale:-1_1] pointer-fine:group-hover/link:opacity-100 pointer-fine:group-hover/link:[translate:1px_-1px] pointer-fine:rtl:group-hover/link:[translate:-1px_-1px] motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:ease-[ease] motion-reduce:group-hover/link:[translate:none]!"
            aria-hidden="true"
          />
          {label === undefined ? <span className="sr-only">{` ${newTabText}`}</span> : null}
        </>
      ) : null}
    </a>
  );
};
Link.displayName = "Link";

export { Link };
