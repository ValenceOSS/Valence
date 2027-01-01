import { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { IconChevronDownFilled } from "@tabler/icons-react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { cn } from "@ValenceLabs/core/functions/cn";
import { spring } from "@ValenceLabs/core/animations/spring";
import { stillTransition } from "@ValenceLabs/core/animations/stillTransition";
import { describePermission } from "@ValenceLanding/content/plugins/describePermission";
import type { PluginDetailsProps } from "@ValenceLanding/components/PluginsPage/components/PluginDetails/PluginDetails.types";

const QUIET_LINK =
  "inline-flex items-center gap-1 text-sm font-semibold text-muted no-underline hover:text-text";

/**
 * Everything about a plugin that most visitors can skip, folded away beneath its card: exactly
 * which sites it talks to and every permission in full, and where its source can be read. Kept
 * behind a disclosure so the card itself says what the plugin is at a glance, while nothing it
 * asks for is ever hidden from somebody who wants to check.
 *
 * @param plugin - The plugin's catalogue entry.
 */
const PluginDetails = ({ plugin }: PluginDetailsProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const prefersReducedMotion = useReducedMotionConfig();
  const transition = prefersReducedMotion === true ? stillTransition : spring;

  return (
    <div className="flex flex-col">
      <Button
        variant="subtle"
        size="sm"
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="gap-1.5 max-sm:h-11 max-sm:-mx-2.5 max-sm:w-[calc(100%+1.25rem)] max-sm:px-2.5 max-sm:[&>.v-btn-text]:flex-1 max-sm:[&>.v-btn-text]:justify-between sm:-ml-1 sm:self-start sm:px-1"
        onClick={() => {
          setIsOpen((was) => !was);
        }}
      >
        {isOpen ? "Hide details" : "Details"}
        <IconChevronDownFilled
          size={14}
          aria-hidden
          className={cn(
            "transition-transform duration-150 motion-reduce:transition-none",
            isOpen ? "rotate-180" : "",
          )}
        />
      </Button>

      <AnimatePresence initial={false}>
        {isOpen ? (
          <motion.div
            key="details"
            id={panelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={transition}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-4 pt-1 max-sm:pb-4 sm:pt-3">
              {plugin.permissions.length === 0 ? (
                <p className="text-sm text-muted">Asks for no permissions.</p>
              ) : (
                <ul
                  aria-label={`Everything ${plugin.name} may do`}
                  className="flex flex-col divide-y divide-border/50"
                >
                  {plugin.permissions.map((permission) => (
                    <li
                      key={permission.kind}
                      className="py-2.5 text-sm leading-relaxed text-muted first:pt-0"
                    >
                      {describePermission(permission)}
                    </li>
                  ))}
                </ul>
              )}

              <Link href={plugin.sourceUrl} className={QUIET_LINK}>
                Read the source
              </Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};

PluginDetails.displayName = "PluginDetails";

export { PluginDetails };
