import { renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { useVolumeBoost } from '@ValenceScreens/playback/useVolumeBoost';
import { VOLUME_BOOST_PROCESSOR } from '@ValenceScreens/playback/VOLUME_BOOST_PROCESSOR';

const contexts: FakeContext[] = [];

const processors: FakeProcessor[] = [];

const browser = {
  refusesWorklet: false,
  refusesContext: false,
  startsHeldBack: false,
  hasNoBoost: false,
  offersNoWorklets: false,
};

class FakeContext {
  readonly currentTime = 2;

  readonly destination = { kind: 'speakers' };

  readonly addModule = vi.fn((address: string) =>
    browser.refusesWorklet ? Promise.reject(new Error(address)) : Promise.resolve(),
  );

  readonly audioWorklet = browser.offersNoWorklets ? undefined : { addModule: this.addModule };

  readonly routed = { connect: vi.fn() };

  state = browser.startsHeldBack ? 'suspended' : 'running';

  readonly resume = vi.fn(() => Promise.resolve());

  readonly close = vi.fn(() => Promise.resolve());

  readonly createMediaElementSource = vi.fn(() => this.routed);

  /**
   * Remembers every context made, for the test to look at.
   */
  constructor() {
    if (browser.refusesContext) {
      throw new Error('No sound device.');
    }

    contexts.push(this);
  }
}

class FakeProcessor {
  readonly boost = { setTargetAtTime: vi.fn() };

  readonly parameters = new Map(browser.hasNoBoost ? [] : [['boost', this.boost]]);

  readonly connect = vi.fn();

  /**
   * Remembers every processor made, and what it was made with.
   *
   * @param context - The context it belongs to.
   * @param name - The processor asked for.
   * @param options - What it was made with.
   */
  constructor(
    readonly context: FakeContext,
    readonly name: string,
    readonly options: AudioWorkletNodeOptions,
  ) {
    processors.push(this);
  }
}

const aVideoOnThePage = () => {
  const element = document.createElement('video');

  document.body.append(element);

  return { current: element };
};

describe('useVolumeBoost', () => {
  beforeEach(() => {
    contexts.length = 0;
    processors.length = 0;
    browser.refusesWorklet = false;
    browser.refusesContext = false;
    browser.startsHeldBack = false;
    browser.hasNoBoost = false;
    browser.offersNoWorklets = false;
    vi.stubGlobal('AudioContext', FakeContext);
    vi.stubGlobal('AudioWorkletNode', FakeProcessor);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it('leaves a video alone until somebody asks for more than its loudest', () => {
    renderHook(() => {
      useVolumeBoost(aVideoOnThePage(), 1);
    });

    expect(contexts).toHaveLength(0);
  });

  it('treats less than no boost as none', () => {
    renderHook(() => {
      useVolumeBoost(aVideoOnThePage(), 0.5);
    });

    expect(contexts).toHaveLength(0);
  });

  it('routes the video through the processor that folds it into stereo, and eases to the boost', async () => {
    const video = aVideoOnThePage();

    renderHook(() => {
      useVolumeBoost(video, 1.5);
    });

    await vi.waitFor(() => {
      expect(processors[0]?.boost.setTargetAtTime).toHaveBeenCalledWith(1.5, 2, expect.any(Number));
    });

    const [context] = contexts;
    const [processor] = processors;

    expect(context?.addModule).toHaveBeenCalledWith(expect.any(String));
    expect(processor?.name).toBe(VOLUME_BOOST_PROCESSOR);
    expect(processor?.options).toEqual({
      outputChannelCount: [2],
      channelCountMode: 'max',
      channelInterpretation: 'discrete',
    });
    expect(context?.createMediaElementSource).toHaveBeenCalledWith(video.current);
    expect(context?.routed.connect).toHaveBeenCalledWith(processor);
    expect(processor?.connect).toHaveBeenCalledWith(context?.destination);
  });

  it('keeps the one route and turns it back down for Off', async () => {
    const video = aVideoOnThePage();
    const { rerender } = renderHook(
      ({ boost }) => {
        useVolumeBoost(video, boost);
      },
      { initialProps: { boost: 3 } },
    );

    rerender({ boost: 1 });

    await vi.waitFor(() => {
      expect(processors[0]?.boost.setTargetAtTime).toHaveBeenCalledTimes(2);
    });

    expect(contexts).toHaveLength(1);
    expect(processors[0]?.boost.setTargetAtTime).toHaveBeenLastCalledWith(1, 2, expect.any(Number));
  });

  it('leaves the video alone where the browser offers no worklets', async () => {
    browser.offersNoWorklets = true;

    renderHook(() => {
      useVolumeBoost(aVideoOnThePage(), 2);
    });

    await vi.waitFor(() => {
      expect(contexts[0]?.close).toHaveBeenCalled();
    });

    expect(contexts[0]?.createMediaElementSource).not.toHaveBeenCalled();
  });

  it('tries again on the next boost where the processor failed to load once', async () => {
    browser.refusesWorklet = true;

    const video = aVideoOnThePage();
    const { rerender } = renderHook(
      ({ boost }) => {
        useVolumeBoost(video, boost);
      },
      { initialProps: { boost: 2 } },
    );

    await vi.waitFor(() => {
      expect(contexts[0]?.close).toHaveBeenCalled();
    });

    browser.refusesWorklet = false;
    rerender({ boost: 3 });

    await vi.waitFor(() => {
      expect(processors[0]?.boost.setTargetAtTime).toHaveBeenCalledWith(3, 2, expect.any(Number));
    });

    expect(contexts).toHaveLength(2);
    expect(contexts[1]?.createMediaElementSource).toHaveBeenCalledWith(video.current);
  });

  it('leaves the video playing as it was where the processor will not load', async () => {
    browser.refusesWorklet = true;

    renderHook(() => {
      useVolumeBoost(aVideoOnThePage(), 2);
    });

    await vi.waitFor(() => {
      expect(contexts[0]?.close).toHaveBeenCalled();
    });

    expect(contexts[0]?.createMediaElementSource).not.toHaveBeenCalled();
  });

  it('leaves the video alone where the processor has no boost to turn', async () => {
    browser.hasNoBoost = true;

    renderHook(() => {
      useVolumeBoost(aVideoOnThePage(), 2);
    });

    await vi.waitFor(() => {
      expect(contexts[0]?.close).toHaveBeenCalled();
    });

    expect(contexts[0]?.createMediaElementSource).not.toHaveBeenCalled();
  });

  it('opens nothing where the browser has no Web Audio', async () => {
    vi.stubGlobal('AudioContext', undefined);

    const video = aVideoOnThePage();
    const { unmount } = renderHook(() => {
      useVolumeBoost(video, 2);
    });

    await Promise.resolve();
    video.current.remove();
    unmount();

    expect(processors).toHaveLength(0);
  });

  it('leaves the video alone where the browser will not open an audio context', async () => {
    browser.refusesContext = true;

    renderHook(() => {
      useVolumeBoost(aVideoOnThePage(), 2);
    });

    await Promise.resolve();

    expect(processors).toHaveLength(0);
  });

  it('wakes a context the browser held back once the video plays or is unmuted', async () => {
    browser.startsHeldBack = true;

    const video = aVideoOnThePage();

    renderHook(() => {
      useVolumeBoost(video, 2);
    });

    await vi.waitFor(() => {
      expect(processors).toHaveLength(1);
    });

    const resumed = contexts[0]?.resume.mock.calls.length ?? 0;

    video.current.dispatchEvent(new Event('play'));
    video.current.dispatchEvent(new Event('volumechange'));

    await vi.waitFor(() => {
      expect(contexts[0]?.resume).toHaveBeenCalledTimes(resumed + 2);
    });
  });

  it('closes the context once the video has left the page', async () => {
    const video = aVideoOnThePage();
    const { unmount } = renderHook(() => {
      useVolumeBoost(video, 2);
    });

    await vi.waitFor(() => {
      expect(processors).toHaveLength(1);
    });

    video.current.remove();
    unmount();

    await vi.waitFor(() => {
      expect(contexts[0]?.close).toHaveBeenCalled();
    });
  });

  it('keeps its route through a rehearsed unmount, where the video never left the page', async () => {
    const video = aVideoOnThePage();

    renderHook(
      () => {
        useVolumeBoost(video, 2);
      },
      { wrapper: StrictMode },
    );

    await vi.waitFor(() => {
      expect(processors[0]?.boost.setTargetAtTime).toHaveBeenCalled();
    });

    expect(contexts).toHaveLength(1);
    expect(contexts[0]?.close).not.toHaveBeenCalled();
  });

  it('has nothing to close for a video never boosted', () => {
    const video = aVideoOnThePage();
    const { unmount } = renderHook(() => {
      useVolumeBoost(video, 1);
    });

    video.current.remove();
    unmount();

    expect(contexts).toHaveLength(0);
  });
});
