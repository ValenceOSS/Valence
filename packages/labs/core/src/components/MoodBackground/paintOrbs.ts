import { reduced } from "@ValenceLabs/core/animations/reduced";
import { compileShader } from "@ValenceLabs/core/components/MoodBackground/compileShader";
import { moodOrbShader } from "@ValenceLabs/core/components/MoodBackground/moodOrbShader";
import type {
  OrbGl,
  OrbPainting,
  Orbs,
} from "@ValenceLabs/core/components/MoodBackground/MoodBackground.types";
import { packedOrbs } from "@ValenceLabs/core/components/MoodBackground/packedOrbs";

const ORB_REACH = 0.24;
const FOLLOWS_WITHIN_MS = 240;
const SETTLED = 0.002;
const PIXEL_BUDGET = 640 * 400;
const VERTEX = "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}";

/** Paints the orbs onto a canvas and eases them towards the ones asked for, drifting if told to, or gives nothing back when the shaders will not compile. */
const paintOrbs = (
  gl: OrbGl,
  canvas: HTMLCanvasElement,
  first: Orbs,
  wanted: () => Orbs,
  drifting: boolean,
): OrbPainting | null => {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, moodOrbShader);
  if (vertex === null || fragment === null) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [time, resolution, orbs, reach, drift] = [
    "u_time",
    "u_resolution",
    "u_orbs",
    "u_reach",
    "u_drift",
  ].map(at);
  const still = reduced();
  const moving = drifting && !still;
  gl.uniform1f(reach ?? null, ORB_REACH);
  gl.uniform1f(drift ?? null, moving ? 1 : 0);
  let shown = first;

  const size = () => {
    const { width, height } = canvas.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio, Math.sqrt(PIXEL_BUDGET / Math.max(width * height, 1)));
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const draw = (now: number) => {
    gl.uniform1f(time ?? null, now / 1000);
    gl.uniform2f(resolution ?? null, canvas.width, canvas.height);
    gl.uniform4fv(orbs ?? null, packedOrbs(shown));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  let frame = 0;
  let last = performance.now();
  const tick = (now: number) => {
    frame = 0;
    const target = wanted();
    const step = still ? 1 : 1 - Math.exp(-(now - last) / FOLLOWS_WITHIN_MS);
    last = now;
    let gap = 0;
    const was = shown;
    shown = target.map((row, i) =>
      row.map((value, j) => {
        const from = was[i]?.[j] ?? value;
        const next = from + (value - from) * step;
        gap = Math.max(gap, Math.abs(value - next));
        return next;
      }),
    );
    if (gap < SETTLED) shown = target;
    draw(now);
    if (moving || gap >= SETTLED) frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (frame !== 0) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const resizes = new ResizeObserver(() => {
    size();
    draw(performance.now());
  });
  resizes.observe(canvas);
  size();
  wake();
  return {
    wake,
    stop: () => {
      cancelAnimationFrame(frame);
      resizes.disconnect();
      return shown;
    },
  };
};

export { paintOrbs };
