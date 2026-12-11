import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, useAnimations, useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { getResponsiveImageUrl } from '../lib/cloudinary';
import type { Department } from '../types/festival';

type QualityTier = 'high' | 'medium' | 'low';

function measureInitialQualityTier(): QualityTier {
  if (typeof navigator === 'undefined') return 'high';
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const ua = navigator.userAgent || '';
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

  if (saveData || (mem !== undefined && mem <= 2) || cores <= 2) {
    return 'low';
  }
  if ((mem !== undefined && mem <= 4) || cores <= 4 || /Android\s+[5-9]\./i.test(ua)) {
    return 'medium';
  }
  return 'high';
}

interface StridesScene3DProps {
  scrollProgressRef: React.MutableRefObject<number>;
  invalidateRef?: React.MutableRefObject<(() => void) | null>;
  isVisible: boolean;
  isTabHidden: boolean;
  isMobile: boolean;
  mountCorridor?: boolean;
  departments?: Department[];
  onLoadProgress?: (pct: number) => void;
  onModelReady: () => void;
  onModelError: () => void;
}

const MODEL_PATH = '/models/meshy-strides-optimized.glb';

function extendMeshopt(loader: { setMeshoptDecoder?: (decoder: typeof MeshoptDecoder) => void }) {
  if (loader.setMeshoptDecoder) {
    loader.setMeshoptDecoder(MeshoptDecoder);
  }
}

/**
 * Hero STRIDES 2K27 GLB model:
 * Computes exact Box3 bounds at runtime and fits the full logo, runner, and 2k27
 * inside the camera frustum with margin on both desktop and mobile.
 */
const StridesLogoModel: React.FC<{
  scrollProgressRef: React.MutableRefObject<number>;
  isMobile: boolean;
  onReady: () => void;
}> = ({ scrollProgressRef, isMobile, onReady }) => {
  const gltf = useGLTF(MODEL_PATH, false, false, extendMeshopt);
  const groupRef = useRef<THREE.Group>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const hasNotifiedReadyRef = useRef(false);
  const materialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const { size, camera, invalidate } = useThree();

  const { centeredScene, bounds } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const mats: THREE.MeshStandardMaterial[] = [];
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        if (mesh.material) {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          // Rich luminous amber-gold & royal-blue speculars matching the bright hero aesthetic; immune to scene fog
          mat.metalness = 0.38;
          mat.roughness = 0.34;
          mat.envMapIntensity = 1.05;
          mat.fog = false;
          // Pre-enable transparency flag once on mount so scroll fade never forces mid-scroll shader recompiles
          mat.transparent = true;
          mat.depthWrite = true;
          mat.opacity = 1;
          mat.needsUpdate = true;
          mat.emissiveIntensity = 0;
          mat.needsUpdate = true;
          mesh.material = mat;
          mats.push(mat);
        }
      }
    });
    materialsRef.current = mats;

    // Compute exact bounding box, boost Z extrusion if relief is thin, and center at (0, 0, 0)
    const rawBox = new THREE.Box3().setFromObject(clone);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);
    const zBoost =
      rawSize.x > 0 && rawSize.z > 0
        ? THREE.MathUtils.clamp((0.14 * rawSize.x) / rawSize.z, 1.0, 2.8)
        : 1.0;
    clone.scale.set(1, 1, zBoost);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    const boxSize = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(boxSize);

    clone.position.set(-center.x, -center.y, -center.z);

    return { centeredScene: clone, bounds: boxSize };
  }, [gltf.scene]);

  // Fit model cleanly to current viewport aspect & camera FOV at z=0 from camera z=3.2
  const fitScale = useMemo(() => {
    const persp = camera as THREE.PerspectiveCamera;
    const fovRad = THREE.MathUtils.degToRad(persp.fov || 38);
    const dist = 3.2;
    const visH = 2 * Math.tan(fovRad / 2) * dist;
    const aspect = size.width / Math.max(1, size.height);
    const visW = visH * aspect;

    const maxW = visW * (isMobile ? 0.78 : 0.48);
    const maxH = visH * (isMobile ? 0.31 : 0.33);
    const sW = maxW / Math.max(0.01, bounds.x);
    const sH = maxH / Math.max(0.01, bounds.y);
    return Math.min(sW, sH);
  }, [camera, size.width, size.height, bounds.x, bounds.y, isMobile]);

  useEffect(() => {
    invalidate();
    if (!hasNotifiedReadyRef.current) {
      hasNotifiedReadyRef.current = true;
      onReady();
    }
    return () => {
      centeredScene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
    };
  }, [centeredScene, invalidate, onReady]);

  useEffect(() => {
    if (isMobile) return;
    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = (e.clientY / window.innerHeight) * 2 - 1;
      if (scrollProgressRef.current < 0.05) {
        invalidate();
      }
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [isMobile, scrollProgressRef, invalidate]);

  useFrame((_state, delta) => {
    if (!hasNotifiedReadyRef.current) {
      hasNotifiedReadyRef.current = true;
      onReady();
    }

    const group = groupRef.current;
    if (!group) return;

    const p = scrollProgressRef.current;

    // Zoom forward smoothly into & past STRIDES 2K27 while dissolving cleanly into the cyber-corridor (p = 0.015 -> 0.105)
    const fadeT = THREE.MathUtils.smoothstep(p, 0.015, 0.105);
    const heroFade = 1 - fadeT;
    const baseLift = (isMobile ? 0.25 : 0.14) - fadeT * 0.07;
    const px = isMobile
      ? 0
      : THREE.MathUtils.clamp(pointerRef.current.x * 0.055, -0.055, 0.055) * Math.max(0, 1 - p * 8);
    const py = isMobile
      ? 0
      : THREE.MathUtils.clamp(-pointerRef.current.y * 0.035, -0.035, 0.035) * Math.max(0, 1 - p * 8);

    const zoomScale = 1 + fadeT * 0.45;
    group.visible = heroFade > 0.01;
    group.scale.setScalar(fitScale * zoomScale);

    for (const mat of materialsRef.current) {
      mat.depthWrite = heroFade >= 0.99;
      mat.opacity = heroFade;
    }

    const damp = isMobile ? 1 : 1 - Math.exp(-6 * delta);
    group.rotation.y += (px - group.rotation.y) * damp;
    group.rotation.x += (py - group.rotation.x) * damp;
    group.position.y += (baseLift - group.position.y) * damp;

    if (
      !isMobile &&
      p < 0.05 &&
      (Math.abs(px - group.rotation.y) > 0.002 || Math.abs(py - group.rotation.x) > 0.002)
    ) {
      invalidate();
    }
  });

  return (
    <group ref={groupRef} scale={fitScale}>
      <primitive object={centeredScene} />
    </group>
  );
};

/**
 * Loads the 66-joint rigged runner-small.glb (optimized from running.glb) and scrubs
 * its Run_03 AnimationClip via AnimationMixer in lockstep with scroll-driven corridor travel.
 */
const RunnerGLBModel: React.FC<{
  scrollProgressRef: React.MutableRefObject<number>;
  isMobile: boolean;
  onReady?: () => void;
}> = ({ scrollProgressRef, isMobile, onReady }) => {
  const { scene, animations } = useGLTF('/models/runner-small.glb');
  const { actions, mixer } = useAnimations(animations, scene);
  const rootRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const notifiedReadyRef = useRef(false);

  useMemo(() => {
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        if (mesh.material) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          mat.envMapIntensity = 1.5;
          mat.needsUpdate = true;
        }
      }
    });
  }, [scene]);

  useEffect(() => {
    const firstClip = Object.keys(actions)[0];
    const runAction = actions['Run_03'] || (firstClip ? actions[firstClip] : null);
    if (runAction) {
      runAction.enabled = true;
      runAction.setEffectiveWeight(1);
      runAction.reset().play();
      runAction.paused = true;
    }
    if (!notifiedReadyRef.current) {
      notifiedReadyRef.current = true;
      onReady?.();
    }
    return () => {
      runAction?.stop();
    };
  }, [actions, onReady]);

  useFrame(() => {
    const p = scrollProgressRef.current;
    const root = rootRef.current;
    if (!root) return;

    const active = p >= 0.08 && p <= 0.87;
    root.visible = active;
    if (!active) return;

    const journeyT = THREE.MathUtils.clamp((p - 0.085) / 0.62, 0, 1);
    const travelZ = -1.6 - journeyT * 21.2;
    root.position.set(0, -1.34, travelZ);

    const firstClip = Object.keys(actions)[0];
    const runAction = actions['Run_03'] || (firstClip ? actions[firstClip] : null);
    if (runAction) {
      if (!runAction.isRunning()) {
        runAction.enabled = true;
        runAction.setEffectiveWeight(1);
        runAction.play();
        runAction.paused = true;
      }
      const clipDuration = runAction.getClip().duration || 0.8;
      // 21.2m travel / ~2.23m stride ~ 9.5 full cycles -> feet lock cleanly to long avenue track
      const rawCycle = (journeyT * 9.5 * clipDuration) % clipDuration;
      const cycleTime = Number.isFinite(rawCycle) && rawCycle >= 0 ? rawCycle : 0;
      runAction.time = cycleTime;
      mixer.update(0);
    }

    if (shadowRef.current) {
      const bob = Math.abs(Math.sin(journeyT * Math.PI * 2 * 9.5));
      const s = 1 - bob * 0.12;
      shadowRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group ref={rootRef} visible={false}>
      <pointLight position={[0, 1.4, 0.8]} intensity={1.35} distance={6} color="#ffe39f" />
      <mesh ref={shadowRef} position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.36, 24]} />
        <meshBasicMaterial color="#0b0c10" transparent opacity={0.45} />
      </mesh>
      {/* Face -Z down the grand arena track toward the monumental gate */}
      <primitive object={scene} scale={isMobile ? 0.88 : 0.78} rotation={[0, Math.PI, 0]} />
    </group>
  );
};

// Desktop camera path: weaves calmly past wall plaques, pauses smoothly inside doorway framing full wall-mounted poster
const CAM_POS_DESKTOP = [
  new THREE.Vector3(0, 0.0, 3.2),          // 01 (p=0.00): Hero centered
  new THREE.Vector3(0, 0.02, 1.45),        // 02 (p=0.10): Forward zoom through dissolving hero
  new THREE.Vector3(0.18, -0.14, -0.5),    // 03 (p=0.17): Balanced Bay 0 & Bay 1 corridor entry
  new THREE.Vector3(-0.62, -0.22, -5.6),   // 04 (p=0.31): Gentle left weave
  new THREE.Vector3(0.62, -0.22, -10.2),   // 05 (p=0.44): Gentle right weave
  new THREE.Vector3(-0.54, -0.20, -14.6),  // 06 (p=0.56): Gentle left weave
  new THREE.Vector3(0.10, -0.04, -18.2),   // 07 (p=0.66): Approach doorway as runner nears threshold
  new THREE.Vector3(0, 0.48, -21.8),       // 08 (p=0.75): Doors open -> look cleanly above runner at poster
  new THREE.Vector3(0, 0.92, -23.7),       // 09 (p=0.86): Poster centered inside doorway with comfortable margins
];

const CAM_LOOK_DESKTOP = [
  new THREE.Vector3(0, 0.0, 0),
  new THREE.Vector3(0, 0.04, -3.5),
  new THREE.Vector3(-0.08, -0.26, -8.5),
  new THREE.Vector3(0.28, -0.34, -11.5),
  new THREE.Vector3(-0.28, -0.34, -15.5),
  new THREE.Vector3(0.24, -0.30, -19.5),
  new THREE.Vector3(0, -0.12, -23.5),
  new THREE.Vector3(0, 0.88, -27.2),
  new THREE.Vector3(0, 1.00, -27.2),
];

// Mobile portrait camera path: centered runner (`x=0`), pulls back smoothly (`z=-19.5`) so runner stays well-proportioned below the full 1024x580 wall-mounted poster
const CAM_POS_MOBILE = [
  new THREE.Vector3(0, 0.0, 3.2),          // 01 (p=0.00): Hero
  new THREE.Vector3(0, 0.10, 1.5),         // 02 (p=0.10): Dissolving Hero transition
  new THREE.Vector3(0, 0.28, 0.6),         // 03 (p=0.17): Runner + staggered Bay 0 uncropped in 360px-430px
  new THREE.Vector3(0, 0.26, -2.8),        // 04 (p=0.31): Passing Bay 0 -> staggered Bay 1
  new THREE.Vector3(0, 0.25, -6.5),        // 05 (p=0.44): Passing Bay 1 -> staggered Bay 2
  new THREE.Vector3(0, 0.25, -9.8),        // 06 (p=0.56): Passing Bay 2 -> staggered Bay 3
  new THREE.Vector3(0, 0.28, -13.1),       // 07 (p=0.66): Passing Bay 3 -> staggered Bay 4 before gate
  new THREE.Vector3(0, 0.58, -18.9),       // 08 (p=0.75): Doors opening -> gentler final zoom keeping runner proportional
  new THREE.Vector3(0, 0.72, -19.5),       // 09 (p=0.86): Full poster centered cleanly above well-framed runner
];

const CAM_LOOK_MOBILE = [
  new THREE.Vector3(0, 0.0, 0),
  new THREE.Vector3(0, -0.02, -3.5),
  new THREE.Vector3(0, -0.08, -8.5),
  new THREE.Vector3(0, -0.10, -12.0),
  new THREE.Vector3(0, -0.10, -16.0),
  new THREE.Vector3(0, -0.10, -19.8),
  new THREE.Vector3(0, -0.04, -24.0),
  new THREE.Vector3(0, 0.72, -27.2),
  new THREE.Vector3(0, 0.86, -27.2),
];

function mapScrollToCamT(p: number): number {
  const s = 1 / 8;
  if (p <= 0.10) return (p / 0.10) * s;
  if (p <= 0.17) return s + ((p - 0.10) / 0.07) * s;
  if (p <= 0.31) return 2 * s + ((p - 0.17) / 0.14) * s;
  if (p <= 0.44) return 3 * s + ((p - 0.31) / 0.13) * s;
  if (p <= 0.56) return 4 * s + ((p - 0.44) / 0.12) * s;
  if (p <= 0.66) return 5 * s + ((p - 0.56) / 0.10) * s;
  if (p <= 0.75) return 6 * s + ((p - 0.66) / 0.09) * s;
  return 7 * s + ((p - 0.75) / 0.12) * s;
}

function easeInOutCubic(x: number): number {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function samplePiecewise(points: THREE.Vector3[], t: number, out: THREE.Vector3) {
  const scaled = THREE.MathUtils.clamp(t, 0, 1) * (points.length - 1);
  const idx = Math.min(points.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const smooth = frac * frac * (3 - 2 * frac);
  out.lerpVectors(points[idx], points[idx + 1], smooth);
}

const MechanicalGate3D: React.FC<{
  scrollProgressRef: React.MutableRefObject<number>;
  onReady?: () => void;
}> = ({ scrollProgressRef, onReady }) => {
  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);
  const chamberLightRef = useRef<THREE.PointLight>(null);
  const floorSpillLightRef = useRef<THREE.SpotLight>(null);
  const { gl } = useThree();
  const notifiedRef = useRef(false);

  const posterTex = useTexture('/assets/strides-official-poster.webp');

  useEffect(() => {
    posterTex.colorSpace = THREE.SRGBColorSpace;
    posterTex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    posterTex.generateMipmaps = true;
    posterTex.minFilter = THREE.LinearMipmapLinearFilter;
    posterTex.magFilter = THREE.LinearFilter;
    posterTex.needsUpdate = true;
    if (!notifiedRef.current) {
      notifiedRef.current = true;
      onReady?.();
    }
  }, [posterTex, gl, onReady]);

  useFrame(() => {
    const p = scrollProgressRef.current;
    const doorOpen = easeInOutCubic((p - 0.62) / 0.13);
    const slideX = 0.73 + doorOpen * 1.52;
    if (leftDoorRef.current) leftDoorRef.current.position.x = -slideX;
    if (rightDoorRef.current) rightDoorRef.current.position.x = slideX;

    // Gentle architectural chamber illumination (kept moderate so poster colors remain true with zero washout)
    if (chamberLightRef.current) {
      chamberLightRef.current.intensity = 1.2 + doorOpen * 2.2;
    }
    if (floorSpillLightRef.current) {
      floorSpillLightRef.current.intensity = 1.0 + doorOpen * 3.2;
    }
  });

  const { brushedTex, portalGlowTex } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 2) {
        const v = 112 + ((y * 17) % 32);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(0, y, 128, 1);
      }
    }
    const brushed = new THREE.CanvasTexture(c);
    brushed.wrapS = THREE.RepeatWrapping;
    brushed.wrapT = THREE.RepeatWrapping;
    brushed.repeat.set(3, 3);

    const pc = document.createElement('canvas');
    pc.width = 256;
    pc.height = 256;
    const pctx = pc.getContext('2d');
    if (pctx) {
      const grad = pctx.createRadialGradient(128, 128, 8, 128, 128, 126);
      grad.addColorStop(0, 'rgba(255, 244, 210, 0.38)');
      grad.addColorStop(0.55, 'rgba(242, 198, 92, 0.18)');
      grad.addColorStop(1, 'rgba(242, 190, 82, 0)');
      pctx.fillStyle = grad;
      pctx.fillRect(0, 0, 256, 256);
    }
    const portalTex = new THREE.CanvasTexture(pc);

    return { brushedTex: brushed, portalGlowTex: portalTex };
  }, []);

  useEffect(() => {
    return () => {
      brushedTex.dispose();
      portalGlowTex.dispose();
    };
  }, [brushedTex, portalGlowTex]);

  // Exact 1024x580 (1.7655:1) official poster dimensions centered in upper doorway above runner
  const posterW = 2.16;
  const posterH = posterW / (1024 / 580);

  const frameMatProps = { color: '#2b2f3a', metalness: 0.76, roughness: 0.36, bumpMap: brushedTex, bumpScale: 0.015 };
  const doorMatProps = { color: '#232630', metalness: 0.82, roughness: 0.32, bumpMap: brushedTex, bumpScale: 0.018 };
  const recessMatProps = { color: '#1b1e26', metalness: 0.7, roughness: 0.45 };
  const goldTrimProps = { color: '#d4af37', metalness: 0.88, roughness: 0.24 };

  return (
    <group position={[0, 0.25, -24.5]} scale={1.22}>
      {/* Threshold contact shadow sitting flush on arena sprint floor */}
      <mesh position={[0, -1.30, 0.25]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.5, 1.4]} />
        <meshBasicMaterial color="#0b0c10" transparent opacity={0.38} depthWrite={false} />
      </mesh>
      {/* Portal chamber floor positioned below the main track floor to prevent z-occlusion */}
      <mesh position={[0, -1.53, -3.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#1a1f2e" metalness={0.35} roughness={0.52} />
      </mesh>

      {[-2.35, 2.35].map((x) => (
        <mesh key={`wall-${x}`} position={[x, 0.2, 0]}>
          <boxGeometry args={[1.6, 3.6, 0.95]} />
          <meshStandardMaterial {...frameMatProps} />
        </mesh>
      ))}

      {[-1.52, 1.52].map((x) => (
        <group key={`pillar-${x}`} position={[x, 0.15, 0.32]}>
          <mesh>
            <boxGeometry args={[0.24, 3.2, 0.45]} />
            <meshStandardMaterial {...frameMatProps} />
          </mesh>
          <mesh position={[x > 0 ? -0.125 : 0.125, 0, 0.18]}>
            <boxGeometry args={[0.025, 3.05, 0.08]} />
            <meshStandardMaterial {...goldTrimProps} />
          </mesh>
        </group>
      ))}

      <mesh position={[0, 1.85, 0.15]}>
        <boxGeometry args={[6.4, 0.55, 0.95]} />
        <meshStandardMaterial {...frameMatProps} />
      </mesh>
      <mesh position={[0, 1.56, 0.42]}>
        <boxGeometry args={[3.2, 0.04, 0.14]} />
        <meshStandardMaterial {...goldTrimProps} />
      </mesh>

      <group ref={leftDoorRef} position={[-0.73, 0.1, 0]}>
        <mesh>
          <boxGeometry args={[1.44, 3.05, 0.22]} />
          <meshStandardMaterial {...doorMatProps} />
        </mesh>
        <mesh position={[-0.08, 0, 0.09]}>
          <boxGeometry args={[1.05, 2.4, 0.06]} />
          <meshStandardMaterial {...recessMatProps} />
        </mesh>
        {[-0.65, 0, 0.65].map((y) => (
          <mesh key={`lrib-${y}`} position={[0, y, 0.12]}>
            <boxGeometry args={[1.38, 0.06, 0.05]} />
            <meshStandardMaterial {...frameMatProps} />
          </mesh>
        ))}
        <mesh position={[0.715, 0, 0.06]}>
          <boxGeometry args={[0.022, 3.0, 0.14]} />
          <meshStandardMaterial {...goldTrimProps} />
        </mesh>
      </group>

      <group ref={rightDoorRef} position={[0.73, 0.1, 0]}>
        <mesh>
          <boxGeometry args={[1.44, 3.05, 0.22]} />
          <meshStandardMaterial {...doorMatProps} />
        </mesh>
        <mesh position={[0.08, 0, 0.09]}>
          <boxGeometry args={[1.05, 2.4, 0.06]} />
          <meshStandardMaterial {...recessMatProps} />
        </mesh>
        {[-0.65, 0, 0.65].map((y) => (
          <mesh key={`rrib-${y}`} position={[0, y, 0.12]}>
            <boxGeometry args={[1.38, 0.06, 0.05]} />
            <meshStandardMaterial {...frameMatProps} />
          </mesh>
        ))}
        <mesh position={[-0.715, 0, 0.06]}>
          <boxGeometry args={[0.022, 3.0, 0.14]} />
          <meshStandardMaterial {...goldTrimProps} />
        </mesh>
      </group>

      {/* Dark architectural chamber back wall behind the opening doors */}
      <mesh position={[0, 0.25, -2.32]}>
        <planeGeometry args={[8.4, 5.2]} />
        <meshStandardMaterial color="#111623" metalness={0.28} roughness={0.78} />
      </mesh>

      {/* Subtle warm halo around back wall edges (behind poster, zero glare over poster surface) */}
      <mesh position={[0, 0.64, -2.29]}>
        <planeGeometry args={[4.4, 3.2]} />
        <meshBasicMaterial
          map={portalGlowTex}
          transparent
          opacity={0.45}
          depthWrite={false}
        />
      </mesh>

      {/* Wall-mounted Official STRIDES 2K27 Poster slightly in front of back wall (z=-2.21) to prevent z-fighting */}
      <group position={[0, 0.64, -2.21]}>
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[posterW + 0.08, posterH + 0.08, 0.03]} />
          <meshStandardMaterial color="#1a2133" metalness={0.78} roughness={0.34} />
        </mesh>
        <mesh position={[0, 0, 0.008]}>
          <planeGeometry args={[posterW, posterH]} />
          <meshBasicMaterial
            map={posterTex}
            toneMapped={false}
            fog={false}
            polygonOffset
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-1}
          />
        </mesh>
      </group>
      <pointLight
        ref={chamberLightRef}
        position={[0, 0.4, -1.6]}
        intensity={1.5}
        distance={10}
        color="#ffe6a3"
      />
      <spotLight
        ref={floorSpillLightRef}
        position={[0, 1.2, -0.8]}
        angle={0.7}
        penumbra={0.8}
        intensity={1.5}
        distance={12}
        color="#ffdf94"
      />
    </group>
  );
};

function getBranchCode(deptName: string, festivalName: string): string {
  const n = deptName.toLowerCase();
  if (n.includes('data science')) return 'DS';
  if (n.includes('machine learning') || n.includes('ai & ml')) return 'AI/ML';
  if (n.includes('cyber')) return 'CYBER';
  if (n.includes('artificial intelligence')) return 'AI';
  if (n.includes('computer science')) return 'CSE';
  if (n.includes('information technology')) return 'IT';
  if (n.includes('electrical')) return 'EEE';
  if (n.includes('electronics')) return 'ECE';
  if (n.includes('civil')) return 'CE';
  if (n.includes('mechanical')) return 'ME';
  return festivalName.slice(0, 3).toUpperCase();
}

function getShortDeptLabel(deptName: string): string {
  const n = deptName.toLowerCase();
  if (n.includes('data science')) return 'CSE — Data Science';
  if (n.includes('machine learning') || n.includes('ai & ml')) return 'CSE — AI & ML';
  if (n.includes('cyber')) return 'CSE — Cyber Security';
  if (n.includes('artificial intelligence')) return 'CSE — AI';
  if (n.includes('computer science')) return 'Computer Science';
  if (n.includes('information technology')) return 'Info. Technology';
  if (n.includes('electrical')) return 'Electrical & EEE';
  if (n.includes('electronics')) return 'Electronics & ECE';
  if (n.includes('civil')) return 'Civil Engineering';
  if (n.includes('mechanical')) return 'Mechanical Engg.';
  return deptName;
}

/**
 * Renders one illuminated department festival plaque mounted on the left or right stadium wall,
 * showing the uploaded department logo (when available) or a high-contrast geometric branch crest + festival title.
 */
const DepartmentWallPlaque: React.FC<{
  department: Department;
  index: number;
  position: [number, number, number];
  rotationY: number;
  scale?: number;
  isMobile?: boolean;
  textureTier: QualityTier;
}> = ({ department, index, position, rotationY, scale = 1, isMobile = false, textureTier }) => {
  const accent = department.accent_color || '#f2d06b';
  const { gl, invalidate } = useThree();
  const maxAniso = useMemo(
    () => Math.min(16, gl.capabilities.getMaxAnisotropy()),
    [gl]
  );

  const plaqueTex = useMemo(() => {
    // Power-of-two high-res canvas + full anisotropic filtering keep wall glyphs crisp at angled mobile views
    const texW = isMobile
      ? (textureTier === 'low' ? 1024 : 2048)
      : (textureTier === 'high' ? 2048 : 1024);
    const texH = texW / 2;
    const scaleFactor = texW / 512;
    const c = document.createElement('canvas');
    c.width = texW;
    c.height = texH;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.scale(scaleFactor, scaleFactor);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;

    let loadedLogoImg: HTMLImageElement | undefined;
    let cancelled = false;

    const paintBase = (logoImg?: HTMLImageElement) => {
      if (!ctx) return;
      const bg = ctx.createLinearGradient(0, 0, 512, 256);
      bg.addColorStop(0, '#0a101f');
      bg.addColorStop(1, '#15223b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 256);

      // Subtle corner accent glow
      const glow = ctx.createRadialGradient(88, 128, 10, 88, 128, 145);
      glow.addColorStop(0, `${accent}40`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 512, 256);

      // Crisp border frame
      ctx.strokeStyle = `${accent}cc`;
      ctx.lineWidth = isMobile ? 5 : 4;
      ctx.strokeRect(10, 10, 492, 236);

      if (isMobile) {
        // Larger mobile crest box & open-counter Manrope glyphs prevent minification blur on phone screens
        ctx.fillStyle = '#070b15';
        ctx.strokeStyle = `${accent}d9`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(22, 34, 138, 188, 16);
        ctx.fill();
        ctx.stroke();

        if (logoImg) {
          const pad = 8;
          const maxW = 138 - pad * 2;
          const maxH = 188 - pad * 2;
          const logoScale = Math.min(maxW / logoImg.naturalWidth, maxH / logoImg.naturalHeight);
          const w = logoImg.naturalWidth * logoScale;
          const h = logoImg.naturalHeight * logoScale;
          ctx.drawImage(logoImg, 22 + (138 - w) / 2, 34 + (188 - h) / 2, w, h);
        } else {
          const code = getBranchCode(department.department_name, department.festival_name);
          ctx.fillStyle = accent;
          ctx.font = '800 32px "Manrope", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(code, 91, 128);
        }

        // Index pill top-right
        ctx.fillStyle = `${accent}33`;
        ctx.beginPath();
        ctx.roundRect(426, 22, 60, 34, 15);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.font = '800 20px "Manrope", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(index + 1).padStart(2, '0'), 456, 39);

        // Bold crisp copy with zero shadowBlur smudge
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.lineJoin = 'round';

        ctx.fillStyle = accent;
        ctx.font = '800 20px "Manrope", system-ui, sans-serif';
        ctx.fillText('DEPARTMENT FEST', 176, 66, 238);

        ctx.font = '800 52px "Manrope", system-ui, sans-serif';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#060a14';
        ctx.strokeText(department.festival_name, 176, 134, 314);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(department.festival_name, 176, 134, 314);

        const shortDept = getShortDeptLabel(department.department_name);
        ctx.font = '700 26px "Manrope", system-ui, sans-serif';
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#060a14';
        ctx.strokeText(shortDept, 176, 188, 314);
        ctx.fillStyle = '#edf1fa';
        ctx.fillText(shortDept, 176, 188, 314);
        return;
      }

      // Desktop layout — left crest medallion box (compact so right typography gets 322px width)
      ctx.fillStyle = '#090e1a';
      ctx.strokeStyle = `${accent}cc`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(24, 42, 124, 172, 16);
      ctx.fill();
      ctx.stroke();

      if (logoImg) {
        const pad = 10;
        const maxW = 124 - pad * 2;
        const maxH = 172 - pad * 2;
        const logoScale = Math.min(maxW / logoImg.naturalWidth, maxH / logoImg.naturalHeight);
        const w = logoImg.naturalWidth * logoScale;
        const h = logoImg.naturalHeight * logoScale;
        ctx.drawImage(logoImg, 24 + (124 - w) / 2, 42 + (172 - h) / 2, w, h);
      } else {
        const code = getBranchCode(department.department_name, department.festival_name);
        ctx.strokeStyle = `${accent}55`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(86, 114, 38, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = accent;
        ctx.font = '700 26px "Manrope", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(code, 86, 116);

        ctx.fillStyle = 'rgba(247, 245, 239, 0.78)';
        ctx.font = '600 13px "Manrope", system-ui, sans-serif';
        ctx.fillText('STRIDES 2K27', 86, 186);
      }

      // Index pill top-right
      ctx.fillStyle = `${accent}2b`;
      ctx.beginPath();
      ctx.roundRect(432, 22, 54, 30, 15);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.font = '700 16px "Manrope", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(index + 1).padStart(2, '0'), 459, 38);

      // Right copy block
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      ctx.fillStyle = accent;
      ctx.font = '700 16px "Manrope", system-ui, sans-serif';
      ctx.fillText('DEPARTMENT FESTIVAL', 166, 70, 260);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 42px "Unbounded", "Manrope", system-ui, sans-serif';
      ctx.fillText(department.festival_name, 166, 124, 320);

      // Department name (high-legibility wrapped up to 2 lines)
      ctx.fillStyle = '#e5e8ef';
      ctx.font = '600 21px "Manrope", system-ui, sans-serif';
      const words = department.department_name.split(' ');
      let line1 = '';
      let line2 = '';
      for (const word of words) {
        if ((line1 + ' ' + word).trim().length <= 25 && !line2) {
          line1 = (line1 + ' ' + word).trim();
        } else {
          line2 = (line2 + ' ' + word).trim();
        }
      }
      ctx.fillText(line1, 166, 170, 320);
      if (line2) ctx.fillText(line2, 166, 200, 320);
    };

    paintBase();

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (cancelled) return;
        paintBase(loadedLogoImg);
        tex.needsUpdate = true;
        invalidate();
      });
    }

    const rawLogoSrc = department.logo_url || department.cover_image_url;
    const logoSrc = rawLogoSrc ? getResponsiveImageUrl(rawLogoSrc, 512) : null;
    if (logoSrc) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        loadedLogoImg = img;
        paintBase(img);
        tex.needsUpdate = true;
        invalidate();
      };
      img.src = logoSrc;
    }

    return {
      tex,
      cancel: () => {
        cancelled = true;
      },
    };
  }, [department.festival_name, department.department_name, department.logo_url, department.cover_image_url, accent, index, maxAniso, isMobile, textureTier, invalidate]);

  useEffect(() => {
    return () => {
      plaqueTex.cancel();
      plaqueTex.tex.dispose();
    };
  }, [plaqueTex]);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Twin rear mounting brackets (shorter on mobile so boards hug close to the walls) */}
      <mesh position={[-0.42, 0, isMobile ? -0.08 : -0.14]}>
        <boxGeometry args={[0.065, 0.20, isMobile ? 0.10 : 0.20]} />
        <meshStandardMaterial color="#181f30" metalness={0.82} roughness={0.34} />
      </mesh>
      <mesh position={[0.42, 0, isMobile ? -0.08 : -0.14]}>
        <boxGeometry args={[0.065, 0.20, isMobile ? 0.10 : 0.20]} />
        <meshStandardMaterial color="#181f30" metalness={0.82} roughness={0.34} />
      </mesh>
      {/* Sleek proportioned dark titanium housing frame (back-offset so display plane never z-fights) */}
      <mesh position={[0, 0, -0.025]}>
        <boxGeometry args={[1.62, 0.84, 0.04]} />
        <meshStandardMaterial color="#1d2436" metalness={0.78} roughness={0.32} />
      </mesh>
      {/* Top glowing accent bar bracket */}
      <mesh position={[0, 0.44, 0.02]}>
        <boxGeometry args={[1.1, 0.022, 0.032]} />
        <meshBasicMaterial color={accent} />
      </mesh>
      {/* Illuminated crisp canvas display cleanly separated (+0.029m in front of housing face) */}
      <mesh position={[0, 0, 0.024]}>
        <planeGeometry args={[1.54, 0.76]} />
        <meshBasicMaterial
          map={plaqueTex.tex}
          toneMapped={false}
          fog={false}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>
    </group>
  );
};

const ChoreographedWorld: React.FC<{
  scrollProgressRef: React.MutableRefObject<number>;
  isMobile: boolean;
  mountCorridor: boolean;
  departments: Department[];
  initialQualityTier: QualityTier;
  qualityTier: QualityTier;
  precompileTick: number;
  onRunnerReady?: () => void;
  onGateReady?: () => void;
}> = ({
  scrollProgressRef,
  isMobile,
  mountCorridor,
  departments,
  initialQualityTier,
  qualityTier,
  precompileTick,
  onRunnerReady,
  onGateReady,
}) => {
  const worldGroupRef = useRef<THREE.Group>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const { camera, gl, scene } = useThree();
  const maxAniso = useMemo(
    () => Math.min(initialQualityTier === 'high' ? 12 : initialQualityTier === 'medium' ? 6 : 2, gl.capabilities.getMaxAnisotropy()),
    [gl, initialQualityTier]
  );
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLook = useMemo(() => new THREE.Vector3(), []);
  const baseFov = isMobile ? 54 : 38;
  const wallHalfW = isMobile ? 1.86 : 3.25;
  const colHalfW = isMobile ? 1.72 : 3.06;
  const plaqueHalfW = isMobile ? 1.30 : 2.48;
  const railHalfW = isMobile ? 0.92 : 1.85;
  const curbHalfW = isMobile ? 1.24 : 2.52;
  const trackW = isMobile ? 2.48 : 5.0;
  const archBeamW = isMobile ? 4.05 : 6.5;
  const archGoldW = isMobile ? 2.8 : 4.2;

  const { trackTexture, plazaTexture, wallTexture } = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#141b2c';
      ctx.fillRect(0, 0, 512, 512);
      // Fine architectural lane markings & tech distance ticks
      ctx.strokeStyle = 'rgba(116, 178, 255, 0.34)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 512; i += 64) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
      for (const x of [96, 176, 336, 416]) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 512);
        ctx.stroke();
      }
      // Illuminated amber sprint center dashes
      ctx.fillStyle = 'rgba(245, 213, 120, 0.52)';
      for (let y = 24; y < 512; y += 128) {
        ctx.fillRect(250, y, 12, 56);
      }
    }
    const trackTex = new THREE.CanvasTexture(canvas);
    trackTex.wrapS = THREE.RepeatWrapping;
    trackTex.wrapT = THREE.RepeatWrapping;
    trackTex.repeat.set(1, 14);
    trackTex.anisotropy = maxAniso;

    // Wide outer plaza deck pattern (eliminates abrupt floor cliff edges on left & right)
    const pc = document.createElement('canvas');
    pc.width = 256;
    pc.height = 256;
    const pctx = pc.getContext('2d');
    if (pctx) {
      pctx.fillStyle = '#0e1320';
      pctx.fillRect(0, 0, 256, 256);
      pctx.strokeStyle = 'rgba(90, 142, 232, 0.2)';
      pctx.lineWidth = 1.5;
      for (let i = 0; i <= 256; i += 64) {
        pctx.beginPath();
        pctx.moveTo(0, i);
        pctx.lineTo(256, i);
        pctx.moveTo(i, 0);
        pctx.lineTo(i, 256);
        pctx.stroke();
      }
    }
    const pTex = new THREE.CanvasTexture(pc);
    pTex.wrapS = THREE.RepeatWrapping;
    pTex.wrapT = THREE.RepeatWrapping;
    pTex.repeat.set(14, 18);
    pTex.anisotropy = maxAniso;

    // Crisp high-res architectural paneled side wall texture (sharp lines, zero mip-blur on grazing angles)
    const wc = document.createElement('canvas');
    wc.width = 1024;
    wc.height = 1024;
    const wctx = wc.getContext('2d');
    if (wctx) {
      const grad = wctx.createLinearGradient(0, 0, 0, 1024);
      grad.addColorStop(0, '#263452');
      grad.addColorStop(0.55, '#1b263d');
      grad.addColorStop(1, '#12192b');
      wctx.fillStyle = grad;
      wctx.fillRect(0, 0, 1024, 1024);
      // Crisp titanium bay panel seams + glowing architectural ribs
      wctx.strokeStyle = 'rgba(156, 202, 255, 0.42)';
      wctx.lineWidth = 5;
      for (let x = 0; x <= 1024; x += 256) {
        wctx.beginPath();
        wctx.moveTo(x, 0);
        wctx.lineTo(x, 1024);
        wctx.stroke();
      }
      wctx.strokeStyle = 'rgba(242, 208, 107, 0.28)';
      wctx.lineWidth = 4;
      for (const y of [256, 768]) {
        wctx.beginPath();
        wctx.moveTo(0, y);
        wctx.lineTo(1024, y);
        wctx.stroke();
      }
    }
    const wTex = new THREE.CanvasTexture(wc);
    wTex.wrapS = THREE.RepeatWrapping;
    wTex.wrapT = THREE.ClampToEdgeWrapping;
    wTex.repeat.set(10, 1);
    wTex.anisotropy = maxAniso;
    wTex.minFilter = THREE.LinearMipmapLinearFilter;
    wTex.magFilter = THREE.LinearFilter;
    wTex.generateMipmaps = true;

    return { trackTexture: trackTex, plazaTexture: pTex, wallTexture: wTex };
  }, [maxAniso]);

  const spatialPoints = useMemo(() => {
    const maxCount = 140;
    const positions = new Float32Array(maxCount * 3);
    for (let i = 0; i < maxCount; i++) {
      const angle = i * 2.39996;
      const radius = 3.2 + ((i * 23) % 100) / 16;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = 0.25 + Math.abs(Math.sin(angle)) * radius * 0.62;
      positions[i * 3 + 2] = -1.2 - (i / maxCount) * 26.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    const activeCount = qualityTier === 'high' ? 140 : qualityTier === 'medium' ? 88 : 40;
    spatialPoints.setDrawRange(0, activeCount);
  }, [spatialPoints, qualityTier]);

  // Precompile shaders AND warm GPU texture uploads (runner + plaques + gate + poster) behind initial loader
  useEffect(() => {
    if (!mountCorridor || precompileTick === 0) return;
    const wg = worldGroupRef.current;
    const prevVis = wg ? wg.visible : false;
    const savedPos = camera.position.clone();
    const savedQuat = camera.quaternion.clone();
    const runnerGroup = wg?.children.find((c) => c.type === 'Group' && c.children.some((g) => g.type === 'Group'));
    const prevRunnerVis = runnerGroup ? runnerGroup.visible : false;
    if (wg) {
      wg.visible = true;
    }
    if (runnerGroup) runnerGroup.visible = true;
    try {
      camera.position.set(0, 0.2, -15.5);
      camera.lookAt(0, 0.1, -24.5);
      camera.updateMatrixWorld();
      gl.compile(scene, camera);
      gl.render(scene, camera);
    } catch {
      // Ignore precompile fallback safely
    } finally {
      camera.position.copy(savedPos);
      camera.quaternion.copy(savedQuat);
      if (runnerGroup) runnerGroup.visible = prevRunnerVis;
      if (wg) wg.visible = prevVis;
    }
  }, [mountCorridor, precompileTick, gl, scene, camera]);

  useEffect(() => {
    return () => {
      trackTexture.dispose();
      plazaTexture.dispose();
      wallTexture.dispose();
      spatialPoints.dispose();
    };
  }, [trackTexture, plazaTexture, wallTexture, spatialPoints]);

  useFrame(() => {
    const p = scrollProgressRef.current;
    const camT = mapScrollToCamT(p);
    const posWaypoints = isMobile ? CAM_POS_MOBILE : CAM_POS_DESKTOP;
    const lookWaypoints = isMobile ? CAM_LOOK_MOBILE : CAM_LOOK_DESKTOP;
    samplePiecewise(posWaypoints, camT, desiredPos);
    samplePiecewise(lookWaypoints, camT, desiredLook);

    // Smooth camera follows native scroll 1:1; mobile keeps up vector strictly vertical (no disorienting lateral bank)
    camera.position.copy(desiredPos);
    if (isMobile) {
      camera.up.set(0, 1, 0);
    } else {
      camera.up.set(desiredPos.x * 0.015, 1, 0).normalize();
    }
    camera.lookAt(desiredLook);

    // Subtle corridor FOV adjustment without wide-angle edge distortion
    const corridorWide = THREE.MathUtils.smoothstep(p, 0.08, 0.17) * (1 - THREE.MathUtils.smoothstep(p, 0.68, 0.81));
    const rushEnvelope =
      THREE.MathUtils.smoothstep(p, 0.13, 0.36) * (1 - THREE.MathUtils.smoothstep(p, 0.66, 0.80));
    const targetFov = baseFov + (isMobile ? corridorWide * 2.5 : rushEnvelope * 4.0);
    const persp = camera as THREE.PerspectiveCamera;
    if (Math.abs(persp.fov - targetFov) > 0.02) {
      persp.fov = targetFov;
      persp.updateProjectionMatrix();
    }

    // Reveal grand stadium corridor & runner together cleanly out of haze as hero dissolves (p >= 0.085)
    if (worldGroupRef.current) {
      worldGroupRef.current.visible = p >= 0.085;
    }
    if (fogRef.current) {
      const fogReveal = THREE.MathUtils.smoothstep(p, 0.085, 0.20);
      fogRef.current.near = THREE.MathUtils.lerp(2.6, 24.0, fogReveal);
      fogRef.current.far = THREE.MathUtils.lerp(8.5, 60.0, fogReveal);
    }
  });

  return (
    <>
      <fog ref={fogRef} attach="fog" args={['#111829', 16, 42]} />

      <hemisphereLight args={['#fff8e8', '#3c4354', 1.32]} />
      <directionalLight position={[0, 1.2, 5.5]} intensity={1.85} color="#fff3d6" />
      <directionalLight position={[3.5, 2.5, 3.0]} intensity={1.35} color="#ffb94d" />
      <directionalLight position={[-3.5, 1.2, 2.5]} intensity={1.08} color="#a6c4eb" />

      {/* Expansive Stadium Boulevard + Cantilevered Arches + Runner + Monumental Gate (staged after Hero LCP) */}
      {mountCorridor && (
        <group ref={worldGroupRef} visible={false}>
          {/* Wide flanking obsidian plaza deck (32m x 36m so no abrupt ground cliff ever appears) */}
          <mesh position={[0, -1.39, -13.5]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[32, 36]} />
            <meshStandardMaterial map={plazaTexture} color="#1b2234" metalness={0.42} roughness={0.5} />
          </mesh>

          {/* Elevated central sprint lane deck stopping cleanly at gate threshold */}
          <mesh position={[0, -1.35, -11.45]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[trackW, 25.9]} />
            <meshStandardMaterial map={trackTexture} color="#283148" metalness={0.44} roughness={0.42} />
          </mesh>

          {/* Primary glowing gold sprint rails ending at gate threshold */}
          {[-railHalfW, railHalfW].map((x) => (
            <mesh key={`rail-${x}`} position={[x, -1.32, -11.7]}>
              <boxGeometry args={[0.04, 0.04, 24.9]} />
              <meshStandardMaterial color="#f5cf60" metalness={0.86} roughness={0.22} />
            </mesh>
          ))}

          {/* Outer sapphire track edge strips ending at gate threshold */}
          {[-curbHalfW, curbHalfW].map((x) => (
            <mesh key={`curb-${x}`} position={[x, -1.34, -11.7]}>
              <boxGeometry args={[0.035, 0.025, 24.9]} />
              <meshBasicMaterial color="#5898ff" />
            </mesh>
          ))}

          {/* Architectural paneled walls stopping flush before MechanicalGate3D front face (z=-23.9) so walls never overlap doors or poster chamber */}
          {[-wallHalfW, wallHalfW].map((x) => (
            <group key={`sidewall-${x}`} position={[x, -0.25, -11.45]}>
              {/* Main paneled architectural titanium wall */}
              <mesh>
                <boxGeometry args={[0.26, 2.4, 24.9]} />
                <meshStandardMaterial map={wallTexture} color="#2c3754" metalness={0.58} roughness={0.35} />
              </mesh>
              {/* Top beveled cornice ledge */}
              <mesh position={[x > 0 ? -0.06 : 0.06, 1.22, 0]}>
                <boxGeometry args={[0.38, 0.14, 24.9]} />
                <meshStandardMaterial color="#2a334a" metalness={0.76} roughness={0.3} />
              </mesh>
              {/* Continuous warm gold mid-wall ribbon light */}
              <mesh position={[x > 0 ? -0.14 : 0.14, 0.32, 0]}>
                <boxGeometry args={[0.025, 0.04, 24.7]} />
                <meshBasicMaterial color="#f5d578" />
              </mesh>
              {/* Lower cool sapphire baseboard glow */}
              <mesh position={[x > 0 ? -0.14 : 0.14, -1.0, 0]}>
                <boxGeometry args={[0.025, 0.038, 24.7]} />
                <meshBasicMaterial color="#5c9eff" />
              </mesh>
            </group>
          ))}

          {/* 6 Expansive architectural stadium arches flanking all 5 wall plaque bays down to the gate */}
          {[-6.65, -9.75, -12.85, -15.95, -19.05, -22.15].map((z) => (
            <group key={`arch-${z}`} position={[0, 0.4, z]}>
              {/* Overhead structural steel canopy beam */}
              <mesh position={[0, 2.55, 0]}>
                <boxGeometry args={[archBeamW, 0.18, 0.28]} />
                <meshStandardMaterial color="#1f2739" metalness={0.76} roughness={0.32} />
              </mesh>
              {/* Warm gold keystone overhead strip */}
              <mesh position={[0, 2.44, 0]}>
                <boxGeometry args={[archGoldW, 0.03, 0.08]} />
                <meshBasicMaterial color="#f5d578" />
              </mesh>
              {/* Slim recessed columns flush along walls (zero occlusion of wall plaques) */}
              {[-colHalfW, colHalfW].map((x) => (
                <group key={`col-${z}-${x}`} position={[x, 0.45, 0]}>
                  <mesh>
                    <boxGeometry args={[0.18, 4.2, 0.24]} />
                    <meshStandardMaterial color="#1d2434" metalness={0.76} roughness={0.34} />
                  </mesh>
                  <mesh position={[x > 0 ? -0.10 : 0.10, 0.15, 0.05]}>
                    <boxGeometry args={[0.022, 3.1, 0.04]} />
                    <meshBasicMaterial color="#68a8ff" />
                  </mesh>
                </group>
              ))}
            </group>
          ))}

          {/* Department Festival Logo & Event Wall Plaques: mobile mounts closer to walls, reduced ~18% (0.46), raised above runner shoulders, and staggered left/right */}
          {departments.slice(0, 10).map((dept, idx) => {
            const isLeft = idx % 2 === 0;
            const bayIndex = Math.floor(idx / 2);
            const bayZ = isMobile
              ? (isLeft ? -7.6 : -9.15) - bayIndex * 3.1
              : -8.2 - bayIndex * 3.1;
            const yawOffset = isMobile ? 0.96 : 0.44;
            return (
              <DepartmentWallPlaque
                key={dept.id}
                department={dept}
                index={idx}
                position={[isLeft ? -plaqueHalfW : plaqueHalfW, isMobile ? 0.46 : -0.18, bayZ]}
                rotationY={isLeft ? Math.PI / 2 - yawOffset : -Math.PI / 2 + yawOffset}
                scale={isMobile ? 0.48 : 1}
                isMobile={isMobile}
                textureTier={initialQualityTier}
              />
            );
          })}

          {/* Spatial tunnel star & bokeh field across full 28m depth */}
          <points geometry={spatialPoints}>
            <pointsMaterial
              color="#b3d1ff"
              size={0.05}
              transparent
              opacity={0.72}
              sizeAttenuation
              depthWrite={false}
            />
          </points>

          <Suspense fallback={null}>
            <RunnerGLBModel
              scrollProgressRef={scrollProgressRef}
              isMobile={isMobile}
              onReady={onRunnerReady}
            />
            <MechanicalGate3D
              scrollProgressRef={scrollProgressRef}
              onReady={onGateReady}
            />
          </Suspense>
        </group>
      )}

      <Environment resolution={initialQualityTier === 'high' ? 32 : initialQualityTier === 'medium' ? 24 : 16} frames={1}>
        <mesh scale={30}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshBasicMaterial side={THREE.BackSide} color="#585042" />
        </mesh>
        <Lightformer
          form="rect"
          intensity={2.1}
          color="#fff3d6"
          position={[0, 1.5, 6]}
          scale={[14, 9, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.75}
          color="#ffc663"
          position={[0, 5, 1]}
          scale={[12, 6, 1]}
          rotation={[Math.PI / 2.4, 0, 0]}
        />
        {initialQualityTier !== 'low' && (
          <>
            <Lightformer
              form="rect"
              intensity={1.45}
              color="#ffa938"
              position={[-5, 1, 2]}
              scale={[7, 7, 1]}
              rotation={[0, Math.PI / 2.5, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.35}
              color="#cce0fa"
              position={[5, 1, 2]}
              scale={[7, 7, 1]}
              rotation={[0, -Math.PI / 2.5, 0]}
            />
          </>
        )}
      </Environment>
    </>
  );
};

class CanvasErrorBoundary extends React.Component<
  { onError: () => void; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { onError: () => void; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const SceneWakeupAndAdaptiveMonitor: React.FC<{
  isVisible: boolean;
  isTabHidden: boolean;
  allAssetsMounted: boolean;
  qualityTier: QualityTier;
  invalidateRef?: React.MutableRefObject<(() => void) | null>;
  onQualityDowngrade: (next: QualityTier) => void;
  onFirstFrameCompiled: () => void;
}> = ({
  isVisible,
  isTabHidden,
  allAssetsMounted,
  qualityTier,
  invalidateRef,
  onQualityDowngrade,
  onFirstFrameCompiled,
}) => {
  const { invalidate, size } = useThree();
  const firedReadyRef = useRef(false);
  const sampleCountRef = useRef(0);
  const sampleTotalMsRef = useRef(0);
  const adaptedRef = useRef(false);

  useEffect(() => {
    if (invalidateRef) {
      invalidateRef.current = () => {
        if (isVisible && !isTabHidden) invalidate();
      };
      return () => {
        invalidateRef.current = null;
      };
    }
  }, [invalidateRef, invalidate, isVisible, isTabHidden]);

  useEffect(() => {
    if (isVisible && !isTabHidden) {
      invalidate();
    }
  }, [isVisible, isTabHidden, size.width, size.height, allAssetsMounted, invalidate]);

  // Once Hero, Runner, and Gate Poster are mounted & precompiled, render the initial p=0 frame outside useFrame and release the loader
  useEffect(() => {
    if (!allAssetsMounted || firedReadyRef.current) return;
    let cancelled = false;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      if (cancelled) return;
      invalidate();
      raf2 = requestAnimationFrame(() => {
        if (cancelled) return;
        invalidate();
        if (!firedReadyRef.current) {
          firedReadyRef.current = true;
          onFirstFrameCompiled();
        }
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [allAssetsMounted, invalidate, onFirstFrameCompiled]);

  useFrame((_state, delta) => {
    if (!firedReadyRef.current) return;

    // Adapt 3D quality downward only if consecutive active scroll frames exceed GPU/CPU budget
    if (firedReadyRef.current && !adaptedRef.current && isVisible && !isTabHidden) {
      const ms = delta * 1000;
      if (ms > 0 && ms < 110) {
        sampleCountRef.current += 1;
        if (sampleCountRef.current > 4) {
          sampleTotalMsRef.current += ms;
          if (sampleCountRef.current >= 24) {
            const avgMs = sampleTotalMsRef.current / 20;
            adaptedRef.current = true;
            if (avgMs > 36 && qualityTier !== 'low') {
              onQualityDowngrade('low');
            } else if (avgMs > 25 && qualityTier === 'high') {
              onQualityDowngrade('medium');
            }
          }
        }
      }
    }
  });

  return null;
};

const StridesScene3D: React.FC<StridesScene3DProps> = ({
  scrollProgressRef,
  invalidateRef,
  isVisible,
  isTabHidden,
  isMobile,
  mountCorridor = true,
  departments = [],
  onLoadProgress,
  onModelReady,
  onModelError,
}) => {
  // On-demand frameloop prevents 60 FPS GPU starvation when stationary while staying 1:1 synchronized on scroll
  const frameloop = isVisible && !isTabHidden ? 'demand' : 'never';
  const cleanupContextRef = useRef<(() => void) | null>(null);
  const [initialQualityTier] = useState<QualityTier>(() => measureInitialQualityTier());
  const [qualityTier, setQualityTier] = useState<QualityTier>(initialQualityTier);
  const [heroReady, setHeroReady] = useState(false);
  const [runnerReady, setRunnerReady] = useState(!mountCorridor);
  const [gateReady, setGateReady] = useState(!mountCorridor);
  const [precompileTick, setPrecompileTick] = useState(0);
  const signaledReadyRef = useRef(false);

  const allAssetsMounted = heroReady && (!mountCorridor || (runnerReady && gateReady));

  useEffect(() => {
    const prevOnProgress = THREE.DefaultLoadingManager.onProgress;
    const prevOnLoad = THREE.DefaultLoadingManager.onLoad;
    const prevOnError = THREE.DefaultLoadingManager.onError;

    THREE.DefaultLoadingManager.onProgress = (_url, loaded, total) => {
      if (total > 0) {
        const pct = Math.min(88, Math.max(10, Math.round((loaded / total) * 84)));
        onLoadProgress?.(pct);
      }
    };
    THREE.DefaultLoadingManager.onLoad = () => {
      onLoadProgress?.(92);
    };
    THREE.DefaultLoadingManager.onError = () => {
      onModelError();
    };

    return () => {
      THREE.DefaultLoadingManager.onProgress = prevOnProgress;
      THREE.DefaultLoadingManager.onLoad = prevOnLoad;
      THREE.DefaultLoadingManager.onError = prevOnError;
    };
  }, [onLoadProgress, onModelError]);

  useEffect(() => {
    if (allAssetsMounted) {
      onLoadProgress?.(95);
      setPrecompileTick((t) => t + 1);
    }
  }, [allAssetsMounted, onLoadProgress]);

  useEffect(() => {
    return () => {
      cleanupContextRef.current?.();
    };
  }, []);

  const handleHeroReady = useCallback(() => setHeroReady(true), []);
  const handleRunnerReady = useCallback(() => setRunnerReady(true), []);
  const handleGateReady = useCallback(() => setGateReady(true), []);
  const handleFirstFrameCompiled = useCallback(() => {
    if (signaledReadyRef.current) return;
    signaledReadyRef.current = true;
    onLoadProgress?.(100);
    onModelReady();
  }, [onLoadProgress, onModelReady]);

  const dprSetting: number | [number, number] =
    qualityTier === 'high'
      ? [1, isMobile ? 2 : 1.6]
      : qualityTier === 'medium'
      ? [1, isMobile ? 1.6 : 1.25]
      : [1, isMobile ? 1.25 : 1];

  return (
    <CanvasErrorBoundary onError={onModelError}>
      <Canvas
        dpr={dprSetting}
        camera={{ position: [0, 0, 3.2], fov: isMobile ? 51 : 38, near: 0.1, far: 75 }}
        frameloop={frameloop}
        gl={{ antialias: qualityTier !== 'low', powerPreference: 'default', alpha: true }}
        onCreated={({ gl, invalidate }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.04;
          const canvasEl = gl.domElement;
          const onLost = (e: Event) => {
            e.preventDefault();
            onModelError();
          };
          const onRestored = () => invalidate();
          canvasEl.addEventListener('webglcontextlost', onLost, false);
          canvasEl.addEventListener('webglcontextrestored', onRestored, false);
          cleanupContextRef.current = () => {
            canvasEl.removeEventListener('webglcontextlost', onLost);
            canvasEl.removeEventListener('webglcontextrestored', onRestored);
          };
        }}
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <SceneWakeupAndAdaptiveMonitor
          isVisible={isVisible}
          isTabHidden={isTabHidden}
          allAssetsMounted={allAssetsMounted}
          qualityTier={qualityTier}
          invalidateRef={invalidateRef}
          onQualityDowngrade={setQualityTier}
          onFirstFrameCompiled={handleFirstFrameCompiled}
        />
        <ChoreographedWorld
          scrollProgressRef={scrollProgressRef}
          isMobile={isMobile}
          mountCorridor={mountCorridor}
          departments={departments}
          initialQualityTier={initialQualityTier}
          qualityTier={qualityTier}
          precompileTick={precompileTick}
          onRunnerReady={handleRunnerReady}
          onGateReady={handleGateReady}
        />
        <Suspense fallback={null}>
          <StridesLogoModel
            scrollProgressRef={scrollProgressRef}
            isMobile={isMobile}
            onReady={handleHeroReady}
          />
        </Suspense>
      </Canvas>
    </CanvasErrorBoundary>
  );
};

export default StridesScene3D;
