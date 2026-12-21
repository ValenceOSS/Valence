import { VOLUME_BOOST_PROCESSOR } from '@ValenceScreens/playback/VOLUME_BOOST_PROCESSOR';

const FRAMES = 128;

const RATE = 1000;

const LOOKAHEAD = 5;

const registered: { name: string; made: AudioWorkletProcessorConstructor }[] = [];

const steady = (value: number) => new Float32Array(FRAMES).fill(value);

const speakers = () => [new Float32Array(FRAMES), new Float32Array(FRAMES)];

const theProcessor = async () => {
  vi.resetModules();
  registered.length = 0;
  vi.stubGlobal('sampleRate', RATE);
  vi.stubGlobal('AudioWorkletProcessor', class {});
  vi.stubGlobal('registerProcessor', (name: string, made: AudioWorkletProcessorConstructor) => {
    registered.push({ name, made });
  });

  await import('@ValenceScreens/playback/volumeBoostWorklet');

  const [entry] = registered;

  if (entry === undefined) {
    throw new Error('Nothing was registered.');
  }

  return { name: entry.name, processor: new entry.made({}) };
};

describe('volumeBoostWorklet', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('registers itself under the name the page asks for', async () => {
    const { name } = await theProcessor();

    expect(name).toBe(VOLUME_BOOST_PROCESSOR);
  });

  it('boosts each block by the boost asked for, and stays alive', async () => {
    const { processor } = await theProcessor();
    const out = speakers();

    expect(processor.process([[steady(0.1), steady(0.2)]], [out], { boost: steady(2) })).toBe(true);
    expect(out[0]?.[LOOKAHEAD]).toBeCloseTo(0.2);
    expect(out[1]?.[LOOKAHEAD]).toBeCloseTo(0.4);
  });

  it('folds a track into stereo afresh when its channel count changes', async () => {
    const { processor } = await theProcessor();
    const out = speakers();

    processor.process([[steady(0.1), steady(0.1)]], [speakers()], {});
    processor.process([[0, 0, 0.5, 0, 0, 0].map(steady)], [out], {});

    expect(out[0]?.[LOOKAHEAD]).toBeCloseTo(0.5 * Math.SQRT1_2);
    expect(out[1]?.[LOOKAHEAD]).toBeCloseTo(0.5 * Math.SQRT1_2);
  });

  it('plays untouched where no boost is given', async () => {
    const { processor } = await theProcessor();
    const out = speakers();

    processor.process([[steady(0.3)]], [out], {});

    expect(out[0]?.[LOOKAHEAD]).toBeCloseTo(0.3);
    expect(out[1]?.[LOOKAHEAD]).toBeCloseTo(0.3);
  });

  it('plays silence before the element has any sound', async () => {
    const { processor } = await theProcessor();
    const out = speakers();

    expect(processor.process([], [out], { boost: steady(2) })).toBe(true);
    expect(out[0]?.every((sample) => sample === 0)).toBe(true);
  });

  it('has nowhere to play into without speakers', async () => {
    const { processor } = await theProcessor();

    expect(processor.process([[steady(0.3)]], [], {})).toBe(true);
  });
});
