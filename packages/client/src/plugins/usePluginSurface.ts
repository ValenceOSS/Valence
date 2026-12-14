import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { actOnPluginSurface } from '@ValenceClient/plugins/actOnPluginSurface';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import type { PluginPlace } from '@ValenceClient/plugins/PluginPlace';
import type { Surface } from '@ValenceSDK/surface/SurfaceSchema';
import type { SurfaceAction } from '@ValenceSDK/surface/SurfaceActionSchema';
import { say } from '@ValenceI18n/say';

type PluginSurfaceHost = {
  askToConfirm: (question: string) => Promise<boolean>;
  openOnServer: (path: string) => Promise<void>;
};

type PluginSurfaceState = {
  surface: Surface | undefined;
  isError: boolean;
  isActing: boolean;
  problem: string | null;
  act: (action: SurfaceAction, fields: Record<string, string | boolean>) => Promise<boolean>;
  retry: () => void;
};

/**
 * One plugin page or panel: what the plugin drew, and how to press something on it. A press the
 * plugin marked as needing confirmation is confirmed first, in whatever way the client asks. Every
 * press goes to the server: where it answers with a page, that page replaces this one; where it
 * answers with somewhere to go, such as the sign-in page of an account being connected, which is
 * always an address on this server, the client opens it in its own way and the page is read again
 * afterwards. A page that asks to be drawn again after a few seconds, such as one showing an import
 * under way, is read again then, while it is open and nothing is being confirmed or answered; a
 * reading that fails keeps the page as it was.
 *
 * @param place - Which page or panel.
 * @param host - How this client asks somebody to confirm, and how it opens a page of the server.
 * @returns The page and the way to act on it, whose answer says whether the plugin was told.
 */
const usePluginSurface = (place: PluginPlace, host: PluginSurfaceHost): PluginSurfaceState => {
  const cache = useQueryClient();
  const query = pluginQueries.surface(place);
  const [isActing, setIsActing] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const read = useQuery({
    ...query,
    structuralSharing: false,
    refetchInterval: (asked) => {
      const seconds = asked.state.data?.redrawAfterSeconds;

      return seconds === undefined || isActing || isAsking ? false : seconds * 1000;
    },
  });

  const act = async (
    action: SurfaceAction,
    fields: Record<string, string | boolean>,
  ): Promise<boolean> => {
    if (action.confirm !== undefined) {
      setIsAsking(true);
    }

    await cache.cancelQueries({ queryKey: query.queryKey });

    if (action.confirm !== undefined) {
      const isConfirmed = await host.askToConfirm(action.confirm).finally(() => {
        setIsAsking(false);
      });

      if (!isConfirmed) {
        return false;
      }
    }

    setIsActing(true);
    setProblem(null);

    try {
      const answer = await actOnPluginSurface(place, { action, fields });

      if (answer.kind === 'surface') {
        cache.setQueryData(query.queryKey, answer.surface);
      } else {
        if (answer.kind === 'navigate') {
          await host.openOnServer(answer.to);
        }

        await cache.invalidateQueries({ queryKey: query.queryKey });
      }

      return true;
    } catch (failure) {
      setProblem(
        failure instanceof Error && failure.message !== ''
          ? failure.message
          : say('client.plugins.usePluginSurface.thatDidNotWorkTryAgain'),
      );

      return false;
    } finally {
      setIsActing(false);
    }
  };

  return {
    surface: read.data,
    isError: read.isError && read.data === undefined,
    isActing,
    problem,
    act,
    retry: () => {
      void read.refetch();
    },
  };
};

export type { PluginSurfaceHost, PluginSurfaceState };

export { usePluginSurface };
