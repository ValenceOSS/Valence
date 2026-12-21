type MoodLight = { color: string; at?: string | undefined; weight?: number | undefined };

type MoodBackgroundProps = {
  lights?: readonly MoodLight[] | undefined;
  drifting?: boolean | undefined;
  className?: string | undefined;
};

type Orbs = number[][];

type OrbGl = Pick<
  WebGL2RenderingContext,
  | 'ARRAY_BUFFER'
  | 'COLOR_BUFFER_BIT'
  | 'COMPILE_STATUS'
  | 'FLOAT'
  | 'FRAGMENT_SHADER'
  | 'STATIC_DRAW'
  | 'TRIANGLES'
  | 'VERTEX_SHADER'
  | 'attachShader'
  | 'bindBuffer'
  | 'bufferData'
  | 'clear'
  | 'clearColor'
  | 'compileShader'
  | 'createBuffer'
  | 'createProgram'
  | 'createShader'
  | 'drawArrays'
  | 'enableVertexAttribArray'
  | 'getAttribLocation'
  | 'getShaderParameter'
  | 'getUniformLocation'
  | 'linkProgram'
  | 'shaderSource'
  | 'uniform1f'
  | 'uniform2f'
  | 'uniform4fv'
  | 'useProgram'
  | 'vertexAttribPointer'
  | 'viewport'
>;

type OrbPainting = { wake: () => void; stop: () => Orbs };

export type { MoodBackgroundProps, MoodLight, OrbGl, OrbPainting, Orbs };
