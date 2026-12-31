import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Words } from "@ValenceMobile/components/Words/Words";
import { ABlock } from "@ValenceMobile/components/APluginSurface/components/ABlock/ABlock";
import { ACardedBlock } from "@ValenceMobile/components/APluginSurface/components/ACardedBlock/ACardedBlock";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { surfaceCardsOf } from "@ValenceMobile/plugins/surfaceCardsOf";
import { usePluginFields } from "@ValenceClient/plugins/usePluginFields";
import type { SurfaceAction } from "@ValenceSDK/surface/SurfaceActionSchema";
import type { APluginSurfaceProps } from "@ValenceMobile/components/APluginSurface/APluginSurface.types";

const styles = StyleSheet.create({
  surface: { gap: 14 },
});

/**
 * A page or panel a plugin drew, laid out from its building blocks with the phone's own parts. The
 * page's fields are held here, starting from what the plugin sent and starting again whenever it
 * sends a new page, and every press, or flip of a switch that acts as it flips, sends all of them
 * back with it.
 *
 * @param pluginId - The plugin that drew it.
 * @param surface - What it drew.
 * @param onAct - Told something was pressed, with every field as it stands.
 * @param isActing - Whether a press is still being carried out.
 * @param onLookAt - Told to open a title's page, where the page it sits on can.
 * @param isCarded - Whether it is laid out in cards, as an account page is, rather than block under
 *   block.
 */
const APluginSurface = ({
  pluginId,
  surface,
  onAct,
  isActing = false,
  onLookAt,
  isCarded = false,
}: APluginSurfaceProps) => {
  const held = usePluginFields(surface, onAct);
  const [pressed, setPressed] = useState<SurfaceAction | null>(null);
  const shared = {
    pluginId,
    fields: held.fields,
    onField: held.change,
    onAct: (action: SurfaceAction) => {
      setPressed(action);
      held.act(action);
    },
    onFlip: held.flip,
    isActing,
    ...(onLookAt === undefined ? {} : { onLookAt }),
  };

  if (isCarded) {
    return (
      <View style={styles.surface}>
        {surfaceCardsOf(
          surface.title === undefined
            ? surface.blocks
            : [{ type: "heading", text: surface.title }, ...surface.blocks],
        ).map((part, at) =>
          part.kind === "loose" ? (
            part.block.type === "text" ? (
              <Words key={at} tone="muted">
                {part.block.text}
              </Words>
            ) : (
              <ABlock key={at} block={part.block} {...shared} />
            )
          ) : (
            <AGroup key={at} {...(part.title === undefined ? {} : { title: part.title })}>
              {part.blocks.map((block, inside) => (
                <ACardedBlock key={inside} block={block} pressed={pressed} {...shared} />
              ))}
            </AGroup>
          ),
        )}
      </View>
    );
  }

  return (
    <View style={styles.surface}>
      {surface.title === undefined ? null : <Words size="heading">{surface.title}</Words>}

      {surface.blocks.map((block, at) => (
        <ABlock
          key={at}
          block={block}
          pluginId={pluginId}
          fields={held.fields}
          onField={held.change}
          onAct={held.act}
          onFlip={held.flip}
          isActing={isActing}
          {...(onLookAt === undefined ? {} : { onLookAt })}
        />
      ))}
    </View>
  );
};

APluginSurface.displayName = "APluginSurface";

export { APluginSurface };
