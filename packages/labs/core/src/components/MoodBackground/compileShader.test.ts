import { describe, expect, it, vi } from "vitest";
import { compileShader } from "@ValenceLabs/core/components/MoodBackground/compileShader";

const gl = (made: WebGLShader | null, ok: boolean) => ({
  COMPILE_STATUS: 0x8b81 as const,
  createShader: vi.fn(() => made),
  shaderSource: vi.fn(),
  compileShader: vi.fn(),
  getShaderParameter: vi.fn(() => ok),
});

describe("compileShader", () => {
  it("gives back the shader once it compiles", () => {
    const shader = {};
    expect(compileShader(gl(shader, true), 1, "void main(){}")).toBe(shader);
  });

  it("gives nothing back when it cannot be made or will not compile", () => {
    expect(compileShader(gl(null, true), 1, "")).toBeNull();
    expect(compileShader(gl({}, false), 1, "")).toBeNull();
  });
});
