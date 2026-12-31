import { List } from "@ValenceLabs/core/components/List/List";
import { PluginBlock } from "@ValenceScreens/components/PluginSurface/components/PluginBlock/PluginBlock";
import type { SurfaceBlock } from "@ValenceSDK/surface/SurfaceBlockSchema";
import type { PluginBlockListProps } from "@ValenceScreens/components/PluginSurface/components/PluginBlockList/PluginBlockList.types";

type Run = { isLines: boolean; blocks: SurfaceBlock[] };

/**
 * Whether a block reads as one line of a list — a row or a switch — and so belongs in one list with
 * the lines beside it, as Valence's own settings are.
 *
 * @param block - The block.
 * @returns Whether it is a line.
 */
const isLine = (block: SurfaceBlock): boolean => block.type === "row" || block.type === "toggle";

/**
 * Draws a plugin's blocks one after another, gathering each run of rows and switches into one labs
 * List, so a plugin's page reads like Valence's own settings rather than loose lines.
 *
 * @param blocks - The blocks, in order.
 */
const PluginBlockList = ({ blocks, ...shared }: PluginBlockListProps) => {
  const runs = blocks.reduce<Run[]>((made, block) => {
    const last = made.at(-1);

    if (last !== undefined && last.isLines === isLine(block)) {
      last.blocks.push(block);

      return made;
    }

    return [...made, { isLines: isLine(block), blocks: [block] }];
  }, []);

  return (
    <div className="flex flex-col gap-3">
      {runs.map((run, at) => {
        const drawn = run.blocks.map((block, index) => (
          <PluginBlock key={`${block.type}-${index.toString()}`} block={block} {...shared} />
        ));

        return run.isLines ? <List key={`run-${at.toString()}`}>{drawn}</List> : drawn;
      })}
    </div>
  );
};

PluginBlockList.displayName = "PluginBlockList";

export { PluginBlockList };
