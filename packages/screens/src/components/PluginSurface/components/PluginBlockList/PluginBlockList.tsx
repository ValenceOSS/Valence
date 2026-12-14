import { PluginBlock } from '@ValenceScreens/components/PluginSurface/components/PluginBlock/PluginBlock';
import { PLUGIN_FRAME } from '@ValenceScreens/components/PluginSurface/PLUGIN_FRAME';
import type { SurfaceBlock } from '@ValenceSDK/surface/SurfaceBlockSchema';
import type { PluginBlockListProps } from './PluginBlockList.types';

type Run = { isLines: boolean; blocks: SurfaceBlock[] };

const LINES = 'flex flex-col divide-y divide-[var(--surface-line)]';

/**
 * Whether a block reads as one line of a list — a row or a switch — and so belongs framed together
 * with the lines beside it, as Valence's own settings are.
 *
 * @param block - The block.
 * @returns Whether it is a line.
 */
const isLine = (block: SurfaceBlock): boolean => block.type === 'row' || block.type === 'toggle';

/**
 * Draws a plugin's blocks one after another, gathering each run of rows and switches into one list,
 * so a plugin's page reads like Valence's own settings rather than loose lines. Set into a card, the
 * lists run to its edges and everything between them keeps the card's margin; anywhere else each
 * list is framed on its own.
 *
 * @param blocks - The blocks, in order.
 * @param isFlush - Whether they fill a card edge to edge.
 */
const PluginBlockList = ({ blocks, isFlush = false, ...shared }: PluginBlockListProps) => {
  const runs = blocks.reduce<Run[]>((made, block) => {
    const last = made.at(-1);

    if (last !== undefined && last.isLines === isLine(block)) {
      last.blocks.push(block);

      return made;
    }

    return [...made, { isLines: isLine(block), blocks: [block] }];
  }, []);

  const drawn = (run: Run) =>
    run.blocks.map((block, at) => (
      <PluginBlock key={`${block.type}-${at.toString()}`} block={block} {...shared} />
    ));

  if (isFlush) {
    return (
      <div className={LINES}>
        {runs.map((run, at) => (
          <div
            key={`run-${at.toString()}`}
            className={run.isLines ? LINES : 'flex flex-col gap-3 px-4 py-3'}
          >
            {drawn(run)}
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      {runs.map((run, at) =>
        run.isLines ? (
          <div key={`run-${at.toString()}`} className={PLUGIN_FRAME}>
            {drawn(run)}
          </div>
        ) : (
          drawn(run)
        ),
      )}
    </>
  );
};

PluginBlockList.displayName = 'PluginBlockList';

export { PluginBlockList };
