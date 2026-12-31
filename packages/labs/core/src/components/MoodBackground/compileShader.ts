import type { OrbGl } from "@ValenceLabs/core/components/MoodBackground/MoodBackground.types";

/** Compiles one shader, or gives nothing back when it will not compile. */
const compileShader = (
  gl: Pick<
    OrbGl,
    "COMPILE_STATUS" | "createShader" | "shaderSource" | "compileShader" | "getShaderParameter"
  >,
  kind: number,
  source: string,
): WebGLShader | null => {
  const shader = gl.createShader(kind);
  if (shader === null) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) === true ? shader : null;
};

export { compileShader };
