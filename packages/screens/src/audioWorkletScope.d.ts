declare class AudioWorkletProcessor {
  readonly port: MessagePort;
}

type AudioWorkletProcessorConstructor = new (
  options: AudioWorkletNodeOptions,
) => AudioWorkletProcessor & {
  process: (
    inputs: Float32Array[][],
    outputs: Float32Array[][],
    parameters: Record<string, Float32Array>,
  ) => boolean;
};

type WorkletParamDescriptor = {
  name: string;
  defaultValue?: number;
  minValue?: number;
  maxValue?: number;
  automationRate?: AutomationRate;
};

declare function registerProcessor(name: string, processor: AudioWorkletProcessorConstructor): void;

declare const sampleRate: number;
