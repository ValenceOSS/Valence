import * as THREE from 'three';
import { buildGlassEnvironment } from './buildGlassEnvironment';
import { buildLogoGeometries } from './buildLogoGeometries';
import { createLiquidGlassMaterial } from './createLiquidGlassMaterial';
import type { LiquidLogoLook, LiquidLogoTheme } from './LiquidLogo.types';

type LiquidLogoHandle = {
  wake: () => void;
  stop: () => void;
};

const ROTATION_SPEED = 0;

const ISOMETRIC_YAW = -Math.PI / 4;

const FRUSTUM_HEIGHT = 3.7;

const MAX_FRAME_SECONDS = 0.05;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const createRenderer = (canvas: HTMLCanvasElement): THREE.WebGLRenderer | null => {
  try {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    return renderer;
  } catch {
    return null;
  }
};

/**
 * Mounts and drives the Three.js isometric liquid-glass logo scene inside the given container and
 * canvas, reacting to theme, reduced motion, viewport visibility, container size, and pointer tilt.
 *
 * @param container - Wrapper element measured for canvas sizing and visibility.
 * @param canvas - Canvas element WebGL renders into.
 * @param readLook - Callback returning the current source URL, theme, and reduced-motion flag.
 * @returns Control handle to sync updated props or dispose all WebGL resources, or null if WebGL is unavailable.
 */
const startLiquidLogo = (
  container: HTMLElement,
  canvas: HTMLCanvasElement,
  readLook: () => LiquidLogoLook,
): LiquidLogoHandle | null => {
  const renderer = createRenderer(canvas);

  if (renderer === null) {
    return null;
  }

  const first = readLook();
  const scene = new THREE.Scene();
  const halfHeight = FRUSTUM_HEIGHT / 2;
  const camera = new THREE.OrthographicCamera(
    -halfHeight,
    halfHeight,
    halfHeight,
    -halfHeight,
    0.1,
    100,
  );

  camera.position.set(0, 5.8, 9.2);
  camera.lookAt(0, 0, 0);

  const logoGroup = new THREE.Group();

  scene.add(logoGroup);

  let activeTheme: LiquidLogoTheme = first.theme;
  let environment = buildGlassEnvironment(renderer, activeTheme);
  let glassMaterial = createLiquidGlassMaterial(environment.texture, activeTheme);
  let geometries: THREE.ExtrudeGeometry[] = [];
  let loadedSrc = '';
  let fetchAbort: AbortController | null = null;

  let isStopped = false;
  let isVisible = true;
  let raf = 0;
  let lastTimestamp = 0;
  let elapsed = 0;
  let baseYaw = ISOMETRIC_YAW;
  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerX = 0;
  let pointerY = 0;

  const clearGeometries = (): void => {
    logoGroup.clear();

    for (const geometry of geometries) {
      geometry.dispose();
    }

    geometries = [];
  };

  const applyGeometries = (svgText: string): void => {
    if (isStopped) {
      return;
    }

    clearGeometries();
    geometries = buildLogoGeometries(svgText);

    for (const geometry of geometries) {
      logoGroup.add(new THREE.Mesh(geometry, glassMaterial));
    }
  };

  const loadSource = (src: string): void => {
    if (src === loadedSrc || src === '') {
      return;
    }

    loadedSrc = src;
    fetchAbort?.abort();
    const controller = new AbortController();

    fetchAbort = controller;

    void fetch(src, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          return null;
        }

        return response.text();
      })
      .then((svgText) => {
        if (svgText === null || controller.signal.aborted || isStopped) {
          return;
        }

        applyGeometries(svgText);
        drawFrame(0);
      })
      .catch(() => undefined);
  };

  const syncTheme = (theme: LiquidLogoTheme): void => {
    if (theme === activeTheme) {
      return;
    }

    activeTheme = theme;
    const nextEnvironment = buildGlassEnvironment(renderer, theme);
    const nextMaterial = createLiquidGlassMaterial(nextEnvironment.texture, theme);

    for (const child of logoGroup.children) {
      if (child instanceof THREE.Mesh) {
        child.material = nextMaterial;
      }
    }

    glassMaterial.dispose();
    environment.dispose();

    environment = nextEnvironment;
    glassMaterial = nextMaterial;
  };

  const resize = (): void => {
    const width = container.clientWidth;
    const height = container.clientHeight;

    if (width <= 0 || height <= 0) {
      return;
    }

    const aspect = width / height;
    const halfWidth = halfHeight * aspect;

    renderer.setSize(width, height, false);
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
  };

  const drawFrame = (dt: number): void => {
    const look = readLook();

    syncTheme(look.theme);

    const ease = dt > 0 ? 1 - Math.exp(-5 * dt) : 1;

    pointerX += (pointerTargetX - pointerX) * ease;
    pointerY += (pointerTargetY - pointerY) * ease;

    if (look.isStill) {
      logoGroup.rotation.set(0, ISOMETRIC_YAW, 0);
      logoGroup.position.y = 0;
    } else {
      elapsed += dt;
      baseYaw += dt * ROTATION_SPEED;
      const pitchTilt = Math.sin(elapsed * 0.4) * 0.04 + pointerY * 0.14;
      const rollTilt = Math.cos(elapsed * 0.35) * 0.03 - pointerX * 0.06;

      logoGroup.rotation.set(pitchTilt, baseYaw + pointerX * 0.24, rollTilt);
      logoGroup.position.y = Math.sin(elapsed * 0.8) * 0.05;
    }

    const stillFlag = look.isStill ? 1 : 0;

    if (glassMaterial.uniforms['uTime'] !== undefined) {
      glassMaterial.uniforms['uTime'].value = elapsed;
    }

    if (glassMaterial.uniforms['uIsStill'] !== undefined) {
      glassMaterial.uniforms['uIsStill'].value = stillFlag;
    }

    renderer.render(scene, camera);
  };

  const tick = (timestamp: number): void => {
    raf = 0;

    if (isStopped || !isVisible || document.hidden) {
      return;
    }

    const look = readLook();
    const dt =
      lastTimestamp === 0 ? 0 : Math.min((timestamp - lastTimestamp) / 1000, MAX_FRAME_SECONDS);

    lastTimestamp = timestamp;
    drawFrame(dt);

    if (!look.isStill) {
      raf = window.requestAnimationFrame(tick);
    }
  };

  const wake = (): void => {
    if (isStopped) {
      return;
    }

    const look = readLook();

    syncTheme(look.theme);
    loadSource(look.src);

    if (look.isStill) {
      if (raf !== 0) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }

      drawFrame(0);

      return;
    }

    if (isVisible && !document.hidden && raf === 0) {
      lastTimestamp = 0;
      raf = window.requestAnimationFrame(tick);
    }
  };

  const onPointerMove = (event: PointerEvent): void => {
    const rect = container.getBoundingClientRect();

    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    pointerTargetX = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    pointerTargetY = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
  };

  const onPointerLeave = (): void => {
    pointerTargetX = 0;
    pointerTargetY = 0;
  };

  const onVisibilityChange = (): void => {
    if (document.hidden) {
      if (raf !== 0) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }

      lastTimestamp = 0;
    } else {
      wake();
    }
  };

  const resizeObserver = new ResizeObserver(() => {
    resize();
    drawFrame(0);
  });

  const intersectionObserver = new IntersectionObserver((entries) => {
    const entry = entries[0];

    if (entry === undefined) {
      return;
    }

    isVisible = entry.isIntersecting;

    if (isVisible) {
      wake();
    } else if (raf !== 0) {
      window.cancelAnimationFrame(raf);
      raf = 0;
      lastTimestamp = 0;
    }
  });

  resizeObserver.observe(container);
  intersectionObserver.observe(container);
  container.addEventListener('pointermove', onPointerMove, { passive: true });
  container.addEventListener('pointerleave', onPointerLeave, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);

  resize();
  wake();

  return {
    wake,
    stop: () => {
      isStopped = true;
      fetchAbort?.abort();

      if (raf !== 0) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }

      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);

      clearGeometries();
      glassMaterial.dispose();
      environment.dispose();
      renderer.dispose();
    },
  };
};

export { startLiquidLogo };
