import { useEffect, useRef, useState } from 'react';
import { channelsOf } from '@ValenceCore/functions/channelsOf';
import { moodOrbShader } from './moodOrbShader';
import type { MoodBackgroundProps, MoodLight } from './MoodBackground.types';
import { HOUSE_LIGHTS } from './HOUSE_LIGHTS';
import { cn } from '@ValenceLabs/core/functions/cn';
import { reduced } from '@ValenceLabs/core/animations/reduced';

const ACROSS = 6;
const DOWN = 4;
const STRONGEST = 0.42;
const FAINTEST = 0.2;
const ORB_REACH = 0.24;
const FOLLOWS_WITHIN_MS = 240;
const SETTLED = 0.002;
const PIXEL_BUDGET = 640 * 400;
const VERTEX = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}';

const BLOOMS = Array.from({ length: ACROSS * DOWN }, (_, at) => ({
  at: `${Math.round((((at % ACROSS) + 0.5) / ACROSS) * 1000) / 10}% ${Math.round(((Math.floor(at / ACROSS) + 0.5) / DOWN) * 1000) / 10}%`,
  strength: STRONGEST - ((STRONGEST - FAINTEST) * Math.floor(at / ACROSS)) / (DOWN - 1),
}));

type Orbs = number[][];

const orbsOf = (lights: readonly MoodLight[]): Orbs => {
  const given = lights.filter((one) => one.color !== '');
  const lit = given.length === 0 ? HOUSE_LIGHTS : given;
  return BLOOMS.map((bloom, at) => {
    const one = lit.length >= BLOOMS.length ? lit[at] : lit[at % lit.length];
    if (one === undefined) return [0, 0, 0, 0, 0, 0];
    const [across = '50%', down = '45%'] = (at < lit.length ? (one.at ?? bloom.at) : bloom.at)
      .trim()
      .split(/\s+/u);
    const [red = 0, green = 0, blue = 0] = channelsOf(one.color) ?? [];
    return [
      Number.parseFloat(across) / 100,
      Number.parseFloat(down) / 100,
      bloom.strength * (one.weight ?? 1),
      red / 255,
      green / 255,
      blue / 255,
    ];
  });
};

const packed = (orbs: Orbs): Float32Array =>
  new Float32Array(
    orbs.flatMap(([x = 0, y = 0, strength = 0, red = 0, green = 0, blue = 0]) => [
      x,
      y,
      strength,
      Math.round(red * 255) * 65536 + Math.round(green * 255) * 256 + Math.round(blue * 255),
    ]),
  );

const compile = (gl: WebGL2RenderingContext, kind: number, source: string) => {
  const shader = gl.createShader(kind);
  if (shader === null) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) === true ? shader : null;
};

/** Soft coloured light behind a page, read from the artwork it shows, glowing in twenty-four orbs that drift a little and ease over to new colours when the artwork changes, fading into the page below. */
const MoodBackground = ({ lights = [], drifting = false, className }: MoodBackgroundProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [firstOrbs] = useState(() => orbsOf(lights));
  const targetRef = useRef<Orbs>(firstOrbs);
  const shownRef = useRef<Orbs>(firstOrbs);
  const keyRef = useRef<string | null>(null);
  const wakeRef = useRef<() => void>(() => undefined);
  const key = lights.map((one) => `${one.color}@${one.at ?? ''}*${one.weight ?? 1}`).join('|');

  useEffect(() => {
    if (keyRef.current === key) return;
    keyRef.current = key;
    targetRef.current = orbsOf(lights);
    wakeRef.current();
  }, [key, lights]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
    if (canvas === null || gl === null || gl === undefined) return undefined;
    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, moodOrbShader);
    const program = gl.createProgram();
    if (vertex === null || fragment === null) return undefined;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const at = (name: string) => gl.getUniformLocation(program, name);
    const [time, resolution, orbs, reach, drift] = [
      'u_time',
      'u_resolution',
      'u_orbs',
      'u_reach',
      'u_drift',
    ].map(at);
    const still = reduced();
    const moving = drifting && !still;
    gl.uniform1f(reach ?? null, ORB_REACH);
    gl.uniform1f(drift ?? null, moving ? 1 : 0);

    const size = () => {
      const { width, height } = canvas.getBoundingClientRect();
      const scale = Math.min(
        devicePixelRatio,
        Math.sqrt(PIXEL_BUDGET / Math.max(width * height, 1)),
      );
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const draw = (now: number) => {
      gl.uniform1f(time ?? null, now / 1000);
      gl.uniform2f(resolution ?? null, canvas.width, canvas.height);
      gl.uniform4fv(orbs ?? null, packed(shownRef.current));
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      frame = 0;
      const target = targetRef.current;
      const step = still ? 1 : 1 - Math.exp(-(now - last) / FOLLOWS_WITHIN_MS);
      last = now;
      let gap = 0;
      shownRef.current = target.map((row, i) =>
        row.map((value, j) => {
          const was = shownRef.current[i]?.[j] ?? value;
          const next = was + (value - was) * step;
          gap = Math.max(gap, Math.abs(value - next));
          return next;
        }),
      );
      if (gap < SETTLED) shownRef.current = target;
      draw(now);
      if (moving || gap >= SETTLED) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (frame !== 0) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    wakeRef.current = wake;
    const resizes = new ResizeObserver(() => {
      size();
      draw(performance.now());
    });
    resizes.observe(canvas);
    size();
    wake();
    return () => {
      cancelAnimationFrame(frame);
      resizes.disconnect();
      wakeRef.current = () => undefined;
    };
  }, [drifting]);

  return (
    <div
      role="presentation"
      className={cn(
        'pointer-events-none absolute inset-x-0 top-0 -z-1 h-[min(140vh,100%)] overflow-hidden [--bloom-strength:1]',
        "[.light_&]:[--bloom-strength:0.9] [:root[data-theme='light']_&]:[--bloom-strength:0.9]",
        className,
      )}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block size-full opacity-(--bloom-strength)"
      />
      <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,transparent_38%,var(--mood-ground,var(--color-frame))_96%)]" />
    </div>
  );
};
MoodBackground.displayName = 'MoodBackground';

export { MoodBackground };
