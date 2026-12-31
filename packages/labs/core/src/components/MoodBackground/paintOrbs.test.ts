import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reduceMotion } from "@ValenceLabs/core/testing/reduceMotion";
import type { OrbGl } from "@ValenceLabs/core/components/MoodBackground/MoodBackground.types";
import { orbsOf } from "@ValenceLabs/core/components/MoodBackground/orbsOf";
import { paintOrbs } from "@ValenceLabs/core/components/MoodBackground/paintOrbs";

const glThat = (compiles = true): OrbGl => ({
  ARRAY_BUFFER: 0x8892,
  COLOR_BUFFER_BIT: 0x4000,
  COMPILE_STATUS: 0x8b81,
  FLOAT: 0x1406,
  FRAGMENT_SHADER: 0x8b30,
  STATIC_DRAW: 0x88e4,
  TRIANGLES: 0x0004,
  VERTEX_SHADER: 0x8b31,
  attachShader: vi.fn(),
  bindBuffer: vi.fn(),
  bufferData: vi.fn(),
  clear: vi.fn(),
  clearColor: vi.fn(),
  compileShader: vi.fn(),
  createBuffer: vi.fn(() => ({})),
  createProgram: vi.fn(() => ({})),
  createShader: vi.fn(() => ({})),
  drawArrays: vi.fn(),
  enableVertexAttribArray: vi.fn(),
  getAttribLocation: vi.fn(() => 0),
  getShaderParameter: vi.fn(() => compiles),
  getUniformLocation: vi.fn(() => ({})),
  linkProgram: vi.fn(),
  shaderSource: vi.fn(),
  uniform1f: vi.fn(),
  uniform2f: vi.fn(),
  uniform4fv: vi.fn(),
  useProgram: vi.fn(),
  vertexAttribPointer: vi.fn(),
  viewport: vi.fn(),
});

const BLUE = orbsOf([{ color: "#3355aa" }]);
const RED = orbsOf([{ color: "#aa3322" }]);

describe("paintOrbs", () => {
  let frames: FrameRequestCallback[] = [];

  beforeEach(() => {
    frames = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((next) => {
      frames.push(next);
      return frames.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const run = (at: number) => {
    const next = frames.shift();
    next?.(at);
    return next !== undefined;
  };

  it("sizes the canvas to its box within a pixel budget and draws", () => {
    const gl = glThat();
    const canvas = document.createElement("canvas");
    vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ width: 1280, height: 800 }),
    );
    paintOrbs(gl, canvas, BLUE, () => BLUE, false);
    expect(canvas.width).toBe(640);
    expect(canvas.height).toBe(400);
    run(performance.now() + 16);
    expect(gl.drawArrays).toHaveBeenCalledWith(gl.TRIANGLES, 0, 3);
    expect(frames).toHaveLength(0);
  });

  it("eases towards new colours until they settle, waking when asked", () => {
    const gl = glThat();
    let wanted = BLUE;
    const painting = paintOrbs(gl, document.createElement("canvas"), BLUE, () => wanted, false);
    run(performance.now());
    wanted = RED;
    painting?.wake();
    painting?.wake();
    expect(frames).toHaveLength(1);
    let at = performance.now();
    let drawn = 0;
    while (run((at += 100))) drawn += 1;
    expect(drawn).toBeGreaterThan(2);
    expect(painting?.stop()).toBe(RED);
  });

  it("jumps straight to new colours when less motion is asked for, and never drifts", () => {
    reduceMotion();
    const gl = glThat();
    paintOrbs(gl, document.createElement("canvas"), BLUE, () => RED, true);
    run(performance.now() + 1);
    expect(frames).toHaveLength(0);
    expect(gl.uniform1f).toHaveBeenCalledWith({}, 0);
  });

  it("keeps drifting while asked to", () => {
    const gl = glThat();
    paintOrbs(gl, document.createElement("canvas"), BLUE, () => BLUE, true);
    run(performance.now() + 16);
    expect(frames).toHaveLength(1);
  });

  it("gives up when the shaders will not compile", () => {
    expect(
      paintOrbs(glThat(false), document.createElement("canvas"), BLUE, () => BLUE, false),
    ).toBeNull();
    const gl = { ...glThat(), createShader: vi.fn(() => null) };
    expect(paintOrbs(gl, document.createElement("canvas"), BLUE, () => BLUE, false)).toBeNull();
  });
});
