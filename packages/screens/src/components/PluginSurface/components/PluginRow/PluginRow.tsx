import { ChevronRight as ChevronRightIcon } from "@keyline-icons/react";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { pluginImageUrl } from "@ValenceClient/plugins/pluginImageUrl";
import { glyphFor } from "@ValenceSDK/surface/glyphFor";
import { PLUGIN_ICONS } from "@ValenceScreens/components/PluginSurface/PLUGIN_ICONS";
import type { PluginRowProps } from "@ValenceScreens/components/PluginSurface/components/PluginRow/PluginRow.types";

/**
 * One line of a plugin's page, as a labs ListRow: a picture or an icon, what it is and a line about
 * it, a badge at the end, and a button where the plugin gave it something to do. Where the plugin
 * named what that is, such as disconnecting an account, the button says so; otherwise it is a quiet
 * arrow named by the row, so each row has one thing to press.
 *
 * @param pluginId - The plugin that drew it.
 * @param row - The row.
 * @param onAct - Told the row's button was pressed.
 * @param isActing - Whether the plugin is still answering the last press.
 */
const PluginRow = ({ pluginId, row, onAct, isActing }: PluginRowProps) => {
  const { action } = row;

  const hasEnd = row.badge !== undefined || action !== undefined;

  return (
    <ListRow
      inline
      title={row.label}
      {...(row.detail === undefined ? {} : { description: row.detail })}
      {...(row.image === undefined
        ? row.icon === undefined
          ? {}
          : { icon: glyphFor(PLUGIN_ICONS, row.icon) }
        : {
            media: (
              <img
                src={pluginImageUrl(pluginId, row.image)}
                alt=""
                loading="lazy"
                className="size-10 rounded-[calc(14px*var(--round))] object-cover"
              />
            ),
          })}
    >
      {hasEnd ? (
        <>
          {row.badge === undefined ? null : (
            <Badge tone="quiet" soft icon={null} size="sm">
              {row.badge}
            </Badge>
          )}
          {action === undefined ? null : row.actionLabel === undefined ? (
            <Button
              variant="ghost"
              size="sm"
              shape="pill"
              icon={ChevronRightIcon}
              label={row.label}
              tooltip={false}
              disabled={isActing}
              onClick={() => {
                onAct(action);
              }}
            />
          ) : (
            <Button
              variant="secondary"
              size="sm"
              shape="pill"
              disabled={isActing}
              onClick={() => {
                onAct(action);
              }}
            >
              {row.actionLabel}
            </Button>
          )}
        </>
      ) : undefined}
    </ListRow>
  );
};

PluginRow.displayName = "PluginRow";

export { PluginRow };
