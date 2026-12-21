// oxlint-disable-next-line import/default -- Vite answers a `?worker&url` import with the bundled worker's address as its default, whatever the module itself exports
import volumeBoostWorkletAddress from '@ValenceScreens/playback/volumeBoostWorklet?worker&url';
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { VOLUME_BOOST_PROCESSOR } from '@ValenceScreens/playback/VOLUME_BOOST_PROCESSOR';

const NO_BOOST = 1;

const EASING_SECONDS = 0.03;

type Amplifier = { context: AudioContext; boost: AudioParam };

type MaybeAudio = { AudioContext?: typeof AudioContext };

type MaybeWorklets = { audioWorklet?: AudioWorklet };

/**
 * Asks a context the browser has held back for want of a click, or interrupted, to play again.
 *
 * @param context - The context to wake.
 */
const wake = (context: AudioContext): void => {
  if (context.state !== 'running' && context.state !== 'closed') {
    void context.resume().catch(() => undefined);
  }
};

/**
 * Opens an audio context, where the browser has Web Audio and lets the page open one.
 *
 * @returns The context, or nothing.
 */
const openContext = (): AudioContext | null => {
  const source: MaybeAudio = window;

  if (source.AudioContext === undefined) {
    return null;
  }

  try {
    return new source.AudioContext();
  } catch {
    return null;
  }
};

/**
 * Builds the processor that folds every channel into stereo, boosts and limits it, where the browser
 * offers worklets, which none does to a page that isn't served securely.
 *
 * @param context - The context to build in.
 * @returns The processor, already playing into the speakers, and its boost, or nothing.
 */
const processorIn = async (
  context: AudioContext,
): Promise<{ processor: AudioWorkletNode; boost: AudioParam } | null> => {
  const worklets: MaybeWorklets = context;

  if (worklets.audioWorklet === undefined) {
    return null;
  }

  await worklets.audioWorklet.addModule(volumeBoostWorkletAddress);

  const processor = new AudioWorkletNode(context, VOLUME_BOOST_PROCESSOR, {
    outputChannelCount: [2],
    channelCountMode: 'max',
    channelInterpretation: 'discrete',
  });
  const boost = processor.parameters.get('boost');

  if (boost === undefined) {
    return null;
  }

  processor.connect(context.destination);

  return { processor, boost };
};

/**
 * Routes an element, which a browser allows only once, through its own audio context and boost.
 *
 * @param element - The element being played.
 * @returns Its amplifier, or nothing where one couldn't be built, leaving the element unrouted.
 */
const amplifierFor = async (element: HTMLMediaElement): Promise<Amplifier | null> => {
  const context = openContext();

  if (context === null) {
    return null;
  }

  wake(context);

  try {
    const built = await processorIn(context);

    if (built === null) {
      void context.close().catch(() => undefined);

      return null;
    }

    context.createMediaElementSource(element).connect(built.processor);

    return { context, boost: built.boost };
  } catch {
    void context.close().catch(() => undefined);

    return null;
  }
};

/**
 * Makes a video louder than its own loudest, routing it through Web Audio the first time more than
 * that is asked for and closing that route once the video has left the page.
 *
 * @param videoRef - The video being played.
 * @param boost - How much louder than its own maximum, where one is untouched.
 */
const useVolumeBoost = (videoRef: RefObject<HTMLMediaElement | null>, boost: number): void => {
  const amplifierRef = useRef<Promise<Amplifier | null> | null>(null);

  useEffect(() => {
    const element = videoRef.current;
    const wanted = Math.max(NO_BOOST, boost);

    if (element === null || (amplifierRef.current === null && wanted === NO_BOOST)) {
      return;
    }

    const attempt = amplifierRef.current ?? amplifierFor(element);

    amplifierRef.current = attempt;

    void attempt.then((amplifier) => {
      if (amplifier === null) {
        if (amplifierRef.current === attempt) {
          amplifierRef.current = null;
        }

        return;
      }

      wake(amplifier.context);
      amplifier.boost.setTargetAtTime(wanted, amplifier.context.currentTime, EASING_SECONDS);
    });
  }, [videoRef, boost]);

  useEffect(() => {
    const element = videoRef.current;
    if (element === null) {
      return undefined;
    }

    const onPlayOrUnmute = () => {
      void amplifierRef.current?.then((amplifier) => {
        if (amplifier !== null) {
          wake(amplifier.context);
        }
      });
    };

    element.addEventListener('play', onPlayOrUnmute);
    element.addEventListener('volumechange', onPlayOrUnmute);

    return () => {
      element.removeEventListener('play', onPlayOrUnmute);
      element.removeEventListener('volumechange', onPlayOrUnmute);

      if (element.isConnected) {
        return;
      }

      const closing = amplifierRef.current;

      amplifierRef.current = null;
      void closing?.then((amplifier) => {
        void amplifier?.context.close();
      });
    };
  }, [videoRef]);
};

export { useVolumeBoost };
