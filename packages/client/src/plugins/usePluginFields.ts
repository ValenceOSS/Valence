import { useState } from 'react';
import { startingFields } from '@ValenceClient/plugins/startingFields';
import type { Surface } from '@ValenceSDK/surface/SurfaceSchema';
import type { SurfaceAction } from '@ValenceSDK/surface/SurfaceActionSchema';

type Fields = Record<string, string | boolean>;

type PluginFields = {
  fields: Fields;
  change: (field: string, value: string | boolean) => void;
  act: (action: SurfaceAction) => void;
  flip: (field: string, isOn: boolean, action: SurfaceAction) => void;
};

type Held = { fields: Fields; changed: readonly string[] };

/**
 * The fields of one plugin page or panel as somebody fills them in. They start from what the plugin
 * drew and start again whenever it draws the page anew, keeping only what somebody changed and has
 * not yet sent, so a page redrawn on a timer doesn't wipe what they were typing. Every press sends
 * every field; a switch that acts as it flips sends them at once, its new value included, and
 * flips back where the plugin was not told, which also keeps what was changed and not sent.
 *
 * @param surface - What the plugin drew.
 * @param onAct - Told something was pressed, with every field, answering whether the plugin was told.
 * @returns The fields, and the ways to change them and to act.
 */
const usePluginFields = (
  surface: Surface,
  onAct: (action: SurfaceAction, fields: Fields) => Promise<boolean>,
): PluginFields => {
  const [drawn, setDrawn] = useState(surface);
  const [held, setHeld] = useState<Held>(() => ({
    fields: startingFields(surface.blocks),
    changed: [],
  }));

  if (drawn !== surface) {
    const starting = startingFields(surface.blocks);
    const kept = held.changed.filter((field) => Object.hasOwn(starting, field));

    setDrawn(surface);
    setHeld({
      fields: {
        ...starting,
        ...Object.fromEntries(kept.map((field) => [field, held.fields[field] ?? ''])),
      },
      changed: kept,
    });
  }

  const send = (
    action: SurfaceAction,
    fields: Fields,
    undo: (was: Held) => Held,
  ): Promise<boolean> => {
    setHeld({ fields, changed: [] });

    return Promise.resolve(onAct(action, fields)).then((isTold) => {
      if (isTold === false) {
        setHeld(undo);
      }

      return isTold !== false;
    });
  };

  const keepingUnsent =
    (sent: Held) =>
    (was: Held): Held => {
      const back = sent.changed.filter(
        (field) => Object.hasOwn(was.fields, field) && !was.changed.includes(field),
      );

      return {
        fields: {
          ...was.fields,
          ...Object.fromEntries(back.map((field) => [field, sent.fields[field] ?? ''])),
        },
        changed: [...new Set([...was.changed, ...back])],
      };
    };

  return {
    fields: held.fields,
    change: (field, value) => {
      setHeld((was) => ({
        fields: { ...was.fields, [field]: value },
        changed: was.changed.includes(field) ? was.changed : [...was.changed, field],
      }));
    },
    act: (action) => {
      void send(action, held.fields, keepingUnsent(held));
    },
    flip: (field, isOn, action) => {
      void send(action, { ...held.fields, [field]: isOn }, (was) => {
        const kept = keepingUnsent(held)(was);

        return { ...kept, fields: { ...kept.fields, [field]: !isOn } };
      });
    },
  };
};

export type { PluginFields };

export { usePluginFields };
