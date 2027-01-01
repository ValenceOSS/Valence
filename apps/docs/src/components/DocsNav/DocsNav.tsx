import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { motion, useReducedMotionConfig } from "motion/react";
import { groupVariants } from "@ValenceLabs/core/animations/groupVariants";
import { revealItemVariants } from "@ValenceLabs/core/animations/revealItemVariants";
import { Collapsible } from "@ValenceLabs/core/components/Collapsible/Collapsible";
import type { DocsNavProps } from "@ValenceDocs/components/DocsNav/DocsNav.types";

/**
 * The list of every page, grouped by section, with the page being read marked.
 *
 * @param sections - What to list.
 * @param isFolded - Whether each section folds away under its title, with only the one being read open.
 * @param onNavigate - Called when a page is chosen, so a drawer showing this can close itself.
 */
const DocsNav = ({ sections, isFolded = false, onNavigate }: DocsNavProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [openedOn] = useState(pathname);

  return isFolded ? (
    <nav aria-label="Documentation" className="-mx-3 flex flex-col">
      {sections.map((section) => (
        <Collapsible
          key={section.id}
          title={section.title}
          aside={section.items.length.toString()}
          defaultOpen={section.items.some((item) => item.path === openedOn)}
        >
          <ul className="flex flex-col">
            {section.items.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
                  className="flex min-h-11 items-center rounded-tile px-3 py-2 text-[0.9375rem] leading-snug text-muted no-underline active:bg-wash data-[status=active]:bg-wash data-[status=active]:font-medium data-[status=active]:text-text pointer-fine:hover:bg-wash focus-visible:[outline:var(--focus-ring)]"
                >
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </Collapsible>
      ))}
    </nav>
  ) : (
    <nav aria-label="Documentation" className="flex flex-col gap-6">
      {sections.map((section) => (
        <div key={section.id} className="flex flex-col gap-0.5">
          <p className="px-3 pb-1.5 text-xs font-medium text-text-muted">{section.title}</p>

          <motion.ul
            initial="hidden"
            animate="shown"
            variants={groupVariants}
            className="flex flex-col gap-0.5"
          >
            {section.items.map((item, index) => (
              <motion.li
                key={item.path}
                custom={index}
                variants={revealItemVariants(prefersReducedMotion)}
                className="list-none"
              >
                <Link
                  to={item.path}
                  {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
                  className="relative block rounded-lg px-3 py-1.5 text-[0.9rem] text-text-muted no-underline transition-colors duration-[var(--duration-fast)] ease-[var(--ease-out)] before:absolute before:start-0 before:top-1/2 before:h-4 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-accent before:opacity-0 hover-hover:hover:bg-[color-mix(in_oklab,var(--color-text)_5%,transparent)] hover-hover:hover:text-text data-[status=active]:bg-[color-mix(in_oklab,var(--color-text)_9%,transparent)] data-[status=active]:font-medium data-[status=active]:text-text data-[status=active]:before:opacity-100"
                >
                  {item.title}
                </Link>
              </motion.li>
            ))}
          </motion.ul>
        </div>
      ))}
    </nav>
  );
};

DocsNav.displayName = "DocsNav";

export { DocsNav };
