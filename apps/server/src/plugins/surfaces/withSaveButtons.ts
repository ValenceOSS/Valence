import type { Surface } from '@ValenceSDK/surface/SurfaceSchema';
import { SurfaceSchema } from '@ValenceSDK/surface/SurfaceSchema';
import type { SurfaceAction } from '@ValenceSDK/surface/SurfaceActionSchema';
import type { SurfaceBlock } from '@ValenceSDK/surface/SurfaceBlockSchema';
import { say } from '@ValenceI18n/say';

/**
 * What an action asks the plugin for, the same whichever order its payload was written in.
 *
 * @param action - The action.
 * @returns Its id, confirmation and payload, as one string.
 */
const askingOf = (action: SurfaceAction): string =>
  JSON.stringify([
    action.id,
    action.confirm ?? null,
    Object.entries(action.payload ?? {}).sort(([one], [other]) => one.localeCompare(other)),
  ]);

/**
 * What every button on a surface sends, in its sections too.
 *
 * @param blocks - The blocks.
 * @returns Each button's action, as `askingOf` gives it.
 */
const buttonsIn = (blocks: readonly SurfaceBlock[]): string[] =>
  blocks.flatMap((block) =>
    block.type === 'section'
      ? buttonsIn(block.children)
      : block.type === 'button'
        ? [askingOf(block.action)]
        : [],
  );

/**
 * One list of blocks with its switches' actions moved onto Save buttons at its end, one for each
 * different action no button on the surface already sends, and the same done inside each section.
 *
 * @param blocks - The blocks.
 * @param pressed - What the surface's own buttons already send.
 * @returns The blocks with a Save button for each action their switches lost.
 */
const settle = (blocks: readonly SurfaceBlock[], pressed: ReadonlySet<string>): SurfaceBlock[] => {
  const actions: SurfaceAction[] = [];
  const settled = blocks.map((block): SurfaceBlock => {
    if (block.type === 'section') {
      return { ...block, children: settle(block.children, pressed) };
    }

    if (block.type !== 'toggle' || block.action === undefined) {
      return block;
    }

    const { action, ...plain } = block;

    if (
      !pressed.has(askingOf(action)) &&
      !actions.some((each) => askingOf(each) === askingOf(action))
    ) {
      actions.push(action);
    }

    return plain;
  });

  return [
    ...settled,
    ...actions.map((action): SurfaceBlock => ({
      type: 'button',
      label: say('common.save'),
      action,
      tone: 'secondary',
    })),
  ];
};

/**
 * Blocks with their switches' actions taken off, for a surface with no room for Save buttons.
 *
 * @param blocks - The blocks.
 * @returns The blocks, their switches only holding a value.
 */
const withoutActions = (blocks: readonly SurfaceBlock[]): SurfaceBlock[] =>
  blocks.map((block): SurfaceBlock => {
    if (block.type === 'section') {
      return { ...block, children: withoutActions(block.children) };
    }

    if (block.type !== 'toggle') {
      return block;
    }

    const { action: _dropped, ...plain } = block;

    return plain;
  });

/**
 * A surface for an app built before a switch could save itself as it flips, which would keep the
 * switch but drop what it does: each switch's action moves onto a Save button after the blocks it
 * sits among, so the switch still saves when that is pressed. Where the buttons would take the
 * surface past its limits, the actions are only taken off.
 *
 * @param surface - The surface as the plugin drew it.
 * @returns The surface with its switches' actions on Save buttons.
 */
const withSaveButtons = (surface: Surface): Surface => {
  const saving = { ...surface, blocks: settle(surface.blocks, new Set(buttonsIn(surface.blocks))) };

  return SurfaceSchema.safeParse(saving).success
    ? saving
    : { ...surface, blocks: withoutActions(surface.blocks) };
};

export { withSaveButtons };
