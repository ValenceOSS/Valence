import { useRef } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import {
  IconBooks,
  IconDownloadFilled,
  IconEyeFilled,
  IconPlaylistFilled,
  IconPlusFilled,
  IconUserCircle,
} from "@tabler/icons-react";
import { useReached } from "@ValenceLabs/core/functions/useReached";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { revealItemVariants } from "@ValenceLabs/core/animations/revealItemVariants";
import { summarisePermissions } from "@ValenceLanding/content/plugins/summarisePermissions";
import { PluginDetails } from "@ValenceLanding/components/PluginsPage/components/PluginDetails/PluginDetails";
import { PluginMark } from "@ValenceLanding/components/PluginsPage/components/PluginMark/PluginMark";
import type { PermissionSummary } from "@ValenceLanding/content/plugins/PermissionSummary";
import type { PluginCardProps } from "@ValenceLanding/components/PluginsPage/components/PluginCard/PluginCard.types";

const KIND_LABELS = { extension: "Extension", theme: "Theme" } as const;

const SUMMARY_GLYPHS: Record<PermissionSummary["kind"], typeof IconBooks> = {
  account: IconUserCircle,
  library: IconBooks,
  viewing: IconEyeFilled,
  playlists: IconPlaylistFilled,
  requests: IconPlusFilled,
};

/**
 * One official plugin as a card: its mark, its name, what kind of plugin it is and which version is
 * current, a few lines on what it does, and in a handful of words what it may reach — with the exact
 * sites and every permission in full folded away beneath, and where to install it from, which a phone
 * leaves to the heading over the cards.
 *
 * @param plugin - The plugin's catalogue entry.
 * @param index - Where it sits in the grid, so it arrives in order.
 */
const PluginCard = ({ plugin, index }: PluginCardProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const cardRef = useRef<HTMLLIElement>(null);
  const isCardReached = useReached(cardRef, { margin: "-60px" });
  const summaries = summarisePermissions(plugin.permissions);

  return (
    <motion.li
      custom={index}
      ref={cardRef}
      initial="hidden"
      animate={isCardReached ? "shown" : "hidden"}
      variants={revealItemVariants(prefersReducedMotion)}
      className="flex h-full list-none flex-col gap-4 rounded-panel bg-[var(--home-card)] p-5 max-sm:pb-2 sm:gap-5 sm:p-6"
    >
      <div className="flex items-start gap-3.5 sm:gap-4">
        <PluginMark plugin={plugin} size="lg" />

        <div className="flex min-w-0 flex-1 flex-col gap-1 sm:gap-1.5">
          <h3 className="text-lg font-semibold leading-tight text-text">{plugin.name}</h3>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
            {plugin.kinds.map((kind) => (
              <Badge key={kind} size="sm">
                {KIND_LABELS[kind]}
              </Badge>
            ))}
            <span>{plugin.author}</span>
            <span className="font-mono text-xs">v{plugin.version}</span>
          </p>
        </div>
      </div>

      <p className="text-sm leading-relaxed text-muted">{plugin.description}</p>

      {summaries.length === 0 ? (
        <p className="text-sm text-muted">Touches none of your things.</p>
      ) : (
        <ul
          aria-label={`What ${plugin.name} may reach`}
          className="flex flex-wrap gap-1.5 sm:gap-2"
        >
          {summaries.map((summary) => {
            const Glyph = SUMMARY_GLYPHS[summary.kind];

            return (
              <li
                key={summary.id}
                className="flex items-center gap-1.5 rounded-full bg-wash px-2.5 py-1 text-xs sm:px-3 font-medium text-text"
              >
                <Glyph size={14} aria-hidden className="shrink-0 text-muted" />
                {summary.label}
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-auto flex flex-col gap-3 border-t border-border/50 pt-2 sm:pt-4">
        <p className="flex items-center gap-2 text-sm text-muted max-sm:hidden">
          <IconDownloadFilled size={16} aria-hidden className="shrink-0" />
          Install from Admin › Plugins
        </p>

        <PluginDetails plugin={plugin} />
      </div>
    </motion.li>
  );
};

PluginCard.displayName = "PluginCard";

export { PluginCard };
