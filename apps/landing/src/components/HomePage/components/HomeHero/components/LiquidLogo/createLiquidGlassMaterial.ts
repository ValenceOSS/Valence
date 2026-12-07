import * as THREE from 'three';
import type { LiquidLogoTheme } from './LiquidLogo.types';

type MaterialPalette = {
  tint: string;
  body: string;
  rim: string;
  edgeGlow: string;
  baseAlpha: number;
};

const MATERIAL_PALETTES: Record<LiquidLogoTheme, MaterialPalette> = {
  dark: {
    tint: '#8cb4ff',
    body: '#254fd4',
    rim: '#dceaff',
    edgeGlow: '#315ef1',
    baseAlpha: 0.9,
  },
  light: {
    tint: '#6692ff',
    body: '#2752df',
    rim: '#ffffff',
    edgeGlow: '#1f49d9',
    baseAlpha: 0.94,
  },
};

const LIQUID_GLASS_VERTEX_SHADER = `
  varying vec3 vWorldNormal;
  varying vec3 vLocalPosition;
  varying vec3 vViewDir;

  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vLocalPosition = position;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPosition.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const LIQUID_GLASS_FRAGMENT_SHADER = `
  uniform samplerCube uEnvMap;
  uniform float uTime;
  uniform float uIsStill;
  uniform float uIor;
  uniform float uDispersion;
  uniform vec3 uTint;
  uniform vec3 uBodyColour;
  uniform vec3 uRimColour;
  uniform vec3 uEdgeGlow;
  uniform float uBaseAlpha;

  varying vec3 vWorldNormal;
  varying vec3 vLocalPosition;
  varying vec3 vViewDir;

  vec3 safeRefract(vec3 incident, vec3 normal, float eta) {
    vec3 refracted = refract(incident, normal, eta);
    return dot(refracted, refracted) > 0.0001 ? normalize(refracted) : reflect(incident, normal);
  }

  void main() {
    vec3 V = normalize(vViewDir);
    vec3 baseN = normalize(vWorldNormal);

    float wave = (1.0 - uIsStill)
      * sin(vLocalPosition.x * 2.2 + uTime * 0.65)
      * cos(vLocalPosition.y * 2.0 - uTime * 0.48);
    vec3 meniscus = vec3(
      vLocalPosition.x * 0.07 + wave * 0.016,
      vLocalPosition.y * 0.07 - wave * 0.014,
      0.0
    );
    vec3 N = normalize(baseN + meniscus);

    vec3 refrR = safeRefract(-V, N, 1.0 / (uIor - uDispersion));
    vec3 refrG = safeRefract(-V, N, 1.0 / uIor);
    vec3 refrB = safeRefract(-V, N, 1.0 / (uIor + uDispersion));

    vec3 refracted = vec3(
      textureCube(uEnvMap, refrR, 1.5).r,
      textureCube(uEnvMap, refrG, 1.5).g,
      textureCube(uEnvMap, refrB, 1.5).b
    ) * uTint;

    vec3 reflDir = reflect(-V, N);
    vec3 reflected = textureCube(uEnvMap, reflDir, 2.1).rgb;

    float NdotV = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = 0.04 + 0.62 * pow(1.0 - NdotV, 3.2);
    float rim = pow(1.0 - NdotV, 2.5);
    float topLift = smoothstep(-0.2, 0.85, N.y);

    vec3 H1 = normalize(normalize(vec3(-0.55, 0.88, 0.72)) + V);
    vec3 H2 = normalize(normalize(vec3(0.76, 0.25, 0.6)) + V);
    float spec1 = pow(max(dot(N, H1), 0.0), 26.0) * 0.26;
    float spec2 = pow(max(dot(N, H2), 0.0), 20.0) * 0.14;

    vec3 coreVolume = mix(uBodyColour * 0.66, uBodyColour * 1.18, topLift * 0.65 + NdotV * 0.35);
    vec3 interior = mix(coreVolume, refracted, 0.5) + uEdgeGlow * (0.14 + topLift * 0.14);
    vec3 colour = mix(interior, reflected, fresnel * 0.44)
      + uRimColour * rim * 0.24
      + vec3(spec1 + spec2);
    float alpha = clamp(
      mix(uBaseAlpha, 1.0, fresnel * 0.9) + (spec1 + spec2) * 0.25,
      0.0,
      1.0
    );

    gl_FragColor = vec4(colour, alpha);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Builds a solid liquid-glass shader material with rich internal cobalt volume, chromatic
 * dispersion, Fresnel studio reflections, and crisp isometric bevel highlights.
 *
 * @param envMap - Studio and aurora cubemap texture sampled by refraction and reflection rays.
 * @param theme - Active site colour theme.
 * @returns Configured `THREE.ShaderMaterial`.
 */
const createLiquidGlassMaterial = (
  envMap: THREE.CubeTexture,
  theme: LiquidLogoTheme,
): THREE.ShaderMaterial => {
  const palette = MATERIAL_PALETTES[theme];

  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: THREE.FrontSide,
    uniforms: {
      uEnvMap: { value: envMap },
      uTime: { value: 0 },
      uIsStill: { value: 0 },
      uIor: { value: 1.52 },
      uDispersion: { value: 0.028 },
      uTint: { value: new THREE.Color(palette.tint) },
      uBodyColour: { value: new THREE.Color(palette.body) },
      uRimColour: { value: new THREE.Color(palette.rim) },
      uEdgeGlow: { value: new THREE.Color(palette.edgeGlow) },
      uBaseAlpha: { value: palette.baseAlpha },
    },
    vertexShader: LIQUID_GLASS_VERTEX_SHADER,
    fragmentShader: LIQUID_GLASS_FRAGMENT_SHADER,
  });
};

export { createLiquidGlassMaterial };
