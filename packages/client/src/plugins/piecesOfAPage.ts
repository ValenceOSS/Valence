import type { SurfaceBlock } from '@ValenceSDK/surface/SurfaceBlockSchema';

type Section = Extract<SurfaceBlock, { type: 'section' }>;

type PagePiece = { kind: 'section'; section: Section } | { kind: 'loose'; blocks: SurfaceBlock[] };

/**
 * Splits a plugin's page into the pieces it is drawn in: each section on its own, and each run of
 * blocks between sections together, so every section can be a card of its own.
 *
 * @param blocks - The page's blocks, in order.
 * @returns The pieces, in order.
 */
const piecesOfAPage = (blocks: readonly SurfaceBlock[]): PagePiece[] =>
  blocks.reduce<PagePiece[]>((made, block) => {
    if (block.type === 'section') {
      return [...made, { kind: 'section', section: block }];
    }

    const last = made.at(-1);

    if (last?.kind === 'loose') {
      return [...made.slice(0, -1), { kind: 'loose', blocks: [...last.blocks, block] }];
    }

    return [...made, { kind: 'loose', blocks: [block] }];
  }, []);

export type { PagePiece };

export { piecesOfAPage };
