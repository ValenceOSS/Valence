import { Link } from '@tanstack/react-router';
import { motion } from 'motion/react';
import { groupVariants } from '@ValenceUI/animations/reveal';
import { RevealItem } from '@ValenceUI/RevealItem';
import type { NavSection } from '@ValenceDocs/content/DocPage.types';

type DocsNavProps = {
  sections: readonly NavSection[];
  onNavigate?: () => void;
};

/**
 * The list of every page, grouped by section, with the page being read marked.
 *
 * @param sections - What to list.
 * @param onNavigate - Called when a page is chosen, so a drawer showing this can close itself.
 */
const DocsNav = ({ sections, onNavigate }: DocsNavProps) => (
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
            <RevealItem key={item.path} index={index} className="list-none">
              <Link
                to={item.path}
                {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
                className="relative block rounded-lg px-3 py-1.5 text-[0.9rem] text-text-muted no-underline transition-colors duration-[var(--duration-fast)] ease-[var(--ease-out)] before:absolute before:start-0 before:top-1/2 before:h-4 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-accent before:opacity-0 hover-hover:hover:bg-[color-mix(in_oklab,var(--color-text)_5%,transparent)] hover-hover:hover:text-text data-[status=active]:bg-[color-mix(in_oklab,var(--color-text)_9%,transparent)] data-[status=active]:font-medium data-[status=active]:text-text data-[status=active]:before:opacity-100"
              >
                {item.title}
              </Link>
            </RevealItem>
          ))}
        </motion.ul>
      </div>
    ))}
  </nav>
);

DocsNav.displayName = 'DocsNav';

export type { DocsNavProps };

export { DocsNav };
