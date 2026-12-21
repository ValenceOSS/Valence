import type { SurfaceBlock } from '@ValenceSDK/surface/SurfaceBlockSchema';

type SurfacePart =
  | { kind: 'loose'; block: SurfaceBlock }
  | { kind: 'card'; title: string | undefined; blocks: SurfaceBlock[] };

/**
 * A plugin's page sorted into the cards an account page is drawn in: each section and list a card
 * under its title, a heading starting a card under it, a divider ending one, and everything else
 * gathered into the card before it — except words and notices with no card open, which stand above
 * the cards on their own, as a page's opening line does. A heading straight over an untitled
 * section or list names it, and one with nothing under it stays a heading.
 *
 * @param blocks - The page's blocks, in order.
 * @returns The page in parts, in order.
 */
const surfaceCardsOf = (blocks: readonly SurfaceBlock[]): SurfacePart[] => {
  const parts: SurfacePart[] = [];
  let open: Extract<SurfacePart, { kind: 'card' }> | null = null;

  for (const block of blocks) {
    if (block.type === 'heading') {
      open = { kind: 'card', title: block.text, blocks: [] };
      parts.push(open);
    } else if (block.type === 'section' || block.type === 'list') {
      const inside = block.type === 'section' ? block.children : block.rows;

      if (open !== null && open.blocks.length === 0 && block.title === undefined) {
        open.blocks.push(...inside);
      } else {
        parts.push({ kind: 'card', title: block.title, blocks: [...inside] });
      }

      open = null;
    } else if (block.type === 'divider') {
      open = null;
    } else if (open === null && (block.type === 'text' || block.type === 'notice')) {
      parts.push({ kind: 'loose', block });
    } else {
      if (open === null) {
        open = { kind: 'card', title: undefined, blocks: [] };
        parts.push(open);
      }

      open.blocks.push(block);
    }
  }

  return parts.flatMap((part): SurfacePart[] =>
    part.kind === 'loose' || part.blocks.length > 0
      ? [part]
      : part.title === undefined
        ? []
        : [{ kind: 'loose', block: { type: 'heading', text: part.title } }],
  );
};

export type { SurfacePart };

export { surfaceCardsOf };
