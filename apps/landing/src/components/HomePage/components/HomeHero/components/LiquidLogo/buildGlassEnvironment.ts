import * as THREE from 'three';
import type { LiquidLogoTheme } from './LiquidLogo.types';

type GlassEnvironment = {
  renderTarget: THREE.WebGLCubeRenderTarget;
  texture: THREE.CubeTexture;
  dispose: () => void;
};

type EnvironmentPalette = {
  zenith: string;
  horizon: string;
  nadir: string;
  accent: string;
  keyIntensity: number;
  blueCard: string;
  blueIntensity: number;
  fillCard: string;
  fillIntensity: number;
};

const PALETTES: Record<LiquidLogoTheme, EnvironmentPalette> = {
  dark: {
    zenith: '#162866',
    horizon: '#2d55d6',
    nadir: '#0b1436',
    accent: '#5c8bff',
    keyIntensity: 1.65,
    blueCard: '#4470ff',
    blueIntensity: 2.1,
    fillCard: '#8fb5ff',
    fillIntensity: 1.45,
  },
  light: {
    zenith: '#eef3ff',
    horizon: '#b8ceff',
    nadir: '#6e95ff',
    accent: '#315ef1',
    keyIntensity: 1.85,
    blueCard: '#315ef1',
    blueIntensity: 1.9,
    fillCard: '#d4e2ff',
    fillIntensity: 1.6,
  },
};

const SKY_VERTEX_SHADER = `
  varying vec3 vDirection;

  void main() {
    vDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uNadir;
  uniform vec3 uAccent;
  varying vec3 vDirection;

  void main() {
    vec3 dir = normalize(vDirection);
    float up = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 base = mix(uNadir, uHorizon, smoothstep(0.08, 0.54, up));
    base = mix(base, uZenith, smoothstep(0.54, 0.95, up));
    float band = exp(-pow((dir.y - 0.12) * 3.0, 2.0)) * (0.55 + 0.45 * cos(dir.x * 1.8));
    vec3 colour = base + uAccent * band * 0.55;
    gl_FragColor = vec4(colour, 1.0);
  }
`;

const STUDIO_CARDS = [
  { position: [-6.5, 7.5, 6], size: [9, 5], kind: 'key' },
  { position: [0, 10, 2], size: [14, 3.2], kind: 'top' },
  { position: [7.5, 2, 4.5], size: [6, 8], kind: 'blue' },
  { position: [-7, -3.5, 5], size: [7, 4.5], kind: 'fill' },
  { position: [1.5, 4.5, -8.5], size: [14, 5.5], kind: 'rim' },
] as const;

/**
 * Renders a prefiltered studio and Valence-blue aurora cubemap once for the glass shader to reflect
 * and refract, matching the active colour theme and freeing temporary scene objects immediately.
 *
 * @param renderer - Active WebGL renderer used to capture the cubemap faces.
 * @param theme - Current site theme so dark and light surfaces get tuned light contrast.
 * @returns The cubemap render target, its texture, and a cleanup helper.
 */
const buildGlassEnvironment = (
  renderer: THREE.WebGLRenderer,
  theme: LiquidLogoTheme,
): GlassEnvironment => {
  const palette = PALETTES[theme];
  const renderTarget = new THREE.WebGLCubeRenderTarget(256, {
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    type: THREE.HalfFloatType,
  });
  const cubeCamera = new THREE.CubeCamera(0.1, 100, renderTarget);
  const envScene = new THREE.Scene();
  const disposables: { dispose: () => void }[] = [];

  const skyGeo = new THREE.SphereGeometry(20, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(palette.zenith) },
      uHorizon: { value: new THREE.Color(palette.horizon) },
      uNadir: { value: new THREE.Color(palette.nadir) },
      uAccent: { value: new THREE.Color(palette.accent) },
    },
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
  });

  disposables.push(skyGeo, skyMat);
  envScene.add(new THREE.Mesh(skyGeo, skyMat));

  for (const card of STUDIO_CARDS) {
    const geometry = new THREE.PlaneGeometry(card.size[0], card.size[1]);
    const color = new THREE.Color(
      card.kind === 'blue' ? palette.blueCard : card.kind === 'fill' ? palette.fillCard : '#ffffff',
    );
    const boost =
      card.kind === 'blue'
        ? palette.blueIntensity
        : card.kind === 'fill'
          ? palette.fillIntensity
          : card.kind === 'top'
            ? palette.keyIntensity * 1.15
            : palette.keyIntensity;

    color.multiplyScalar(boost);

    const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geometry, material);

    mesh.position.set(card.position[0], card.position[1], card.position[2]);
    mesh.lookAt(0, 0, 0);
    disposables.push(geometry, material);
    envScene.add(mesh);
  }

  cubeCamera.update(renderer, envScene);

  for (const item of disposables) {
    item.dispose();
  }

  return {
    renderTarget,
    texture: renderTarget.texture,
    dispose: () => {
      renderTarget.dispose();
    },
  };
};

export { buildGlassEnvironment };
