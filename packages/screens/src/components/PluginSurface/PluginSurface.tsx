import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Section } from "@ValenceLabs/core/components/Section/Section";
import { cn } from "@ValenceLabs/core/functions/cn";
import { piecesOfAPage } from "@ValenceClient/plugins/piecesOfAPage";
import { usePluginFields } from "@ValenceClient/plugins/usePluginFields";
import { PluginBlockList } from "@ValenceScreens/components/PluginSurface/components/PluginBlockList/PluginBlockList";
import type { PluginSurfaceProps } from "@ValenceScreens/components/PluginSurface/PluginSurface.types";

/**
 * A plugin's page or panel, drawn from the building blocks it described. The plugin never draws
 * anything itself: it says what should be there, and this puts Valence's own controls there. What
 * somebody fills in stays here until they press something, or flip a switch that acts as it flips,
 * and then everything they filled in goes with it.
 *
 * @param pluginId - The plugin that drew it.
 * @param surface - What it drew.
 * @param onAct - Told something was pressed, with every field's value.
 * @param isActing - Whether the plugin is still answering the last press.
 * @param isPage - Whether it fills a page of its own: the page names it, so the plugin's title is left
 *   off, and each of its sections is a labs Section of its own, as Valence's own settings are.
 * @param className - Extra classes for the caller's own layout.
 */
const PluginSurface = ({
  pluginId,
  surface,
  onAct,
  isActing = false,
  isPage = false,
  className,
}: PluginSurfaceProps) => {
  const held = usePluginFields(surface, onAct);

  const shared = {
    pluginId,
    fields: held.fields,
    onField: held.change,
    onAct: held.act,
    onFlip: held.flip,
    isActing,
  };

  if (isPage) {
    return (
      <div className={cn("flex flex-col gap-4", className)}>
        {piecesOfAPage(surface.blocks).map((piece, at) =>
          piece.kind === "section" && piece.section.title !== undefined ? (
            <Section key={`piece-${at.toString()}`} title={piece.section.title}>
              <PluginBlockList blocks={piece.section.children} {...shared} />
            </Section>
          ) : piece.kind === "section" ? (
            <Card key={`piece-${at.toString()}`} look="well" padding="sm">
              <PluginBlockList blocks={piece.section.children} {...shared} />
            </Card>
          ) : piece.blocks.every((block) => block.type === "text") ? (
            <PluginBlockList key={`piece-${at.toString()}`} blocks={piece.blocks} {...shared} />
          ) : (
            <Card key={`piece-${at.toString()}`} look="well" padding="sm">
              <PluginBlockList blocks={piece.blocks} {...shared} />
            </Card>
          ),
        )}
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {surface.title === undefined ? null : (
        <h2 className="text-lg font-semibold tracking-tight text-text">{surface.title}</h2>
      )}

      <PluginBlockList blocks={surface.blocks} {...shared} />
    </div>
  );
};

PluginSurface.displayName = "PluginSurface";

export { PluginSurface };
