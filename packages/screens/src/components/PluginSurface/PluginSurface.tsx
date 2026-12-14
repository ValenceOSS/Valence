import { useEffect, useMemo, useState } from 'react';
import { cn } from '@ValenceUI/cn';
import { startingFields } from '@ValenceClient/plugins/startingFields';
import { piecesOfAPage } from '@ValenceClient/plugins/piecesOfAPage';
import { PanelCard } from '@ValenceUI/PanelCard';
import type { SurfaceAction } from '@ValenceSDK/surface/SurfaceActionSchema';
import { PluginBlockList } from '@ValenceScreens/components/PluginSurface/components/PluginBlockList/PluginBlockList';
import type { PluginSurfaceProps } from './PluginSurface.types';

/**
 * A plugin's page or panel, drawn from the building blocks it described. The plugin never draws
 * anything itself: it says what should be there, and this puts Valence's own controls there. What
 * somebody fills in stays here until they press something, and then everything they filled in goes
 * with the press.
 *
 * @param pluginId - The plugin that drew it.
 * @param surface - What it drew.
 * @param onAct - Told something was pressed, with every field's value.
 * @param isActing - Whether the plugin is still answering the last press.
 * @param isPage - Whether it fills a page of its own: the page names it, so the plugin's title is left
 *   off, and each of its sections is a card of its own, as Valence's own settings are.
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
  const starting = useMemo(() => startingFields(surface.blocks), [surface.blocks]);
  const [fields, setFields] = useState(starting);

  useEffect(() => {
    setFields(starting);
  }, [starting]);

  const shared = {
    pluginId,
    fields,
    onField: (field: string, value: string | boolean) => {
      setFields((was) => ({ ...was, [field]: value }));
    },
    onAct: (action: SurfaceAction) => {
      onAct(action, fields);
    },
    isActing,
  };

  if (isPage) {
    return (
      <div className={cn('flex flex-col gap-4', className)}>
        {piecesOfAPage(surface.blocks).map((piece, at) =>
          piece.kind === 'section' ? (
            <PanelCard
              key={`piece-${at.toString()}`}
              {...(piece.section.title === undefined ? {} : { title: piece.section.title })}
              isFlush
            >
              <PluginBlockList blocks={piece.section.children} isFlush {...shared} />
            </PanelCard>
          ) : piece.blocks.every((block) => block.type === 'text') ? (
            <PluginBlockList key={`piece-${at.toString()}`} blocks={piece.blocks} {...shared} />
          ) : (
            <PanelCard key={`piece-${at.toString()}`} isFlush>
              <PluginBlockList blocks={piece.blocks} isFlush {...shared} />
            </PanelCard>
          ),
        )}
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {surface.title === undefined ? null : (
        <h2 className="text-lg font-semibold tracking-tight text-text">{surface.title}</h2>
      )}

      <PluginBlockList blocks={surface.blocks} {...shared} />
    </div>
  );
};

PluginSurface.displayName = 'PluginSurface';

export { PluginSurface };
