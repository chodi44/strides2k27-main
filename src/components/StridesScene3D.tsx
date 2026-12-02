import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

interface StridesScene3DProps {
  scrollProgressRef: React.MutableRefObject<number>;
  isVisible: boolean;
  isTabHidden: boolean;
  isMobile: boolean;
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
          // Preserve Meshy's rich orange-gold & royal-blue baseColor saturation while keeping subtle bevel speculars
          mat.metalness = 0.34;
          mat.roughness = 0.42;
          mat.envMapIntensity = 0.85;
          mat.emissive = new THREE.Color('#000000');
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

    const maxW = visW * (isMobile ? 0.84 : 0.56);
    const maxH = visH * (isMobile ? 0.36 : 0.38);
    const sW = maxW / Math.max(0.01, bounds.x);
    const sH = maxH / Math.max(0.01, bounds.y);
    return Math.min(sW, sH);
  }, [camera, size.width, size.height, bounds.x, bounds.y, isMobile]);

  useEffect(() => {
    invalidate();
    return () => {
      centeredScene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
    };
  }, [centeredScene, invalidate]);

  useEffect(() => {
    if (isMobile) return;
    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [isMobile]);

  useFrame((state, delta) => {
    if (!hasNotifiedReadyRef.current) {
      hasNotifiedReadyRef.current = true;
      onReady();
    }

    const group = groupRef.current;
    if (!group) return;

    const p = scrollProgressRef.current;
    const t = state.clock.elapsedTime;

    const fadeT = THREE.MathUtils.smoothstep(p, 0.05, 0.18);
    const heroFade = 1 - fadeT;
    const baseLift = (isMobile ? 0.22 : 0.10) + fadeT * 0.16;
    const idleY = baseLift + Math.sin(t * 1.1) * 0.01 * Math.max(0, 1 - p * 5);
    const px = isMobile
      ? 0
      : THREE.MathUtils.clamp(pointerRef.current.x * 0.055, -0.055, 0.055) * Math.max(0, 1 - p * 5);
    const py = isMobile
      ? 0
      : THREE.MathUtils.clamp(-pointerRef.current.y * 0.035, -0.035, 0.035) * Math.max(0, 1 - p * 5);

    const shrink = 1 - THREE.MathUtils.smoothstep(p, 0.02, 0.18) * 0.28;
    group.visible = heroFade > 0.01;
    group.scale.setScalar(fitScale * shrink);

    for (const mat of materialsRef.current) {
      const needAlpha = heroFade < 0.99;
      if (mat.transparent !== needAlpha) {
        mat.transparent = needAlpha;
        mat.depthWrite = !needAlpha;
        mat.needsUpdate = true;
      }
      mat.opacity = heroFade;
    }

    const damp = 1 - Math.exp(-6 * delta);
    group.rotation.y += (px - group.rotation.y) * damp;
    group.rotation.x += (py - group.rotation.x) * damp;
    group.position.y += (idleY - group.position.y) * damp;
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
}> = ({ scrollProgressRef }) => {
  const { scene, animations } = useGLTF('/models/runner-small.glb');
  const { actions, mixer } = useAnimations(animations, scene);
  const rootRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);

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
      runAction.reset().play();
      runAction.paused = true;
    }
  }, [actions]);

  useFrame(() => {
    const p = scrollProgressRef.current;
    const root = rootRef.current;
    if (!root) return;

    const active = p >= 0.14 && p <= 0.84;
    root.visible = active;
    if (!active) return;

    const journeyT = THREE.MathUtils.clamp((p - 0.16) / 0.62, 0, 1);
    const travelZ = -2.2 - journeyT * 6.4;
    root.position.set(0, -1.34, travelZ);

    const firstClip = Object.keys(actions)[0];
    const runAction = actions['Run_03'] || (firstClip ? actions[firstClip] : null);
    if (runAction) {
      const clipDuration = runAction.getClip().duration || 0.8;
      // 6.4m travel / ~2.2m stride ~ 2.91 cycles -> match feet to corridor floor
      const cycleTime = (journeyT * 3.0 * clipDuration) % clipDuration;
      runAction.time = cycleTime;
      mixer.update(0);
    }

    if (shadowRef.current) {
      const bob = Math.abs(Math.sin(journeyT * Math.PI * 2 * 3.0));
      const s = 1 - bob * 0.12;
      shadowRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group ref={rootRef} visible={false}>
      <mesh ref={shadowRef} position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.36, 24]} />
        <meshBasicMaterial color="#0b0c10" transparent opacity={0.45} />
      </mesh>
      {/* Face -Z down the corridor toward the mechanical gate */}
      <primitive object={scene} scale={0.72} rotation={[0, Math.PI, 0]} />
    </group>
  );
};

// Camera path: Opening Hero -> Corridor Glide -> Runner Follow -> Gate Approach -> Portal Pass-Through
const CAM_POS_WAYPOINTS = [
  new THREE.Vector3(0, 0.0, 3.2),        // 01 Hero: full centered logo
  new THREE.Vector3(0.32, -0.12, 0.65),  // 02 Transition forward into corridor as hero fades
  new THREE.Vector3(1.15, -0.42, -2.9),  // 03 Runner side-quarter follow
  new THREE.Vector3(-1.05, -0.38, -6.1), // 04 Runner opposite-side follow
  new THREE.Vector3(0, -0.15, -7.8),     // 05 Gate Approach (outside z=-10.6 gate)
  new THREE.Vector3(0, -0.15, -12.2),    // 06 Pass through open doorway
];

const CAM_LOOK_WAYPOINTS = [
  new THREE.Vector3(0, 0.0, 0),
  new THREE.Vector3(0, -0.5, -2.8),
  new THREE.Vector3(0, -0.68, -4.6),
  new THREE.Vector3(0, -0.62, -7.6),
  new THREE.Vector3(0, -0.1, -11.5),
  new THREE.Vector3(0, -0.1, -16.0),
];

function mapScrollToCamT(p: number): number {
  if (p <= 0.12) return (p / 0.12) * 0.12;
  if (p <= 0.74) return 0.12 + ((p - 0.12) / 0.62) * 0.66;
  if (p <= 0.85) return 0.78 + ((p - 0.74) / 0.11) * 0.04;
  return 0.82 + ((p - 0.85) / 0.15) * 0.18;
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
}> = ({ scrollProgressRef }) => {
  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);
  const chamberLightRef = useRef<THREE.PointLight>(null);
  const floorSpillLightRef = useRef<THREE.SpotLight>(null);

  useFrame(() => {
    const p = scrollProgressRef.current;
    const doorOpen = easeInOutCubic((p - 0.74) / 0.15);
    const slideX = 0.73 + doorOpen * 1.52;
    if (leftDoorRef.current) leftDoorRef.current.position.x = -slideX;
    if (rightDoorRef.current) rightDoorRef.current.position.x = slideX;

    if (chamberLightRef.current) {
      chamberLightRef.current.intensity = 1.6 + doorOpen * 7.5;
    }
    if (floorSpillLightRef.current) {
      floorSpillLightRef.current.intensity = 1.2 + doorOpen * 14.0;
    }
  });

  const brushedTex = useMemo(() => {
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
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  }, []);

  const frameMatProps = { color: '#2b2f3a', metalness: 0.76, roughness: 0.36, bumpMap: brushedTex, bumpScale: 0.015 };
  const doorMatProps = { color: '#232630', metalness: 0.82, roughness: 0.32, bumpMap: brushedTex, bumpScale: 0.018 };
  const recessMatProps = { color: '#1b1e26', metalness: 0.7, roughness: 0.45 };
  const goldTrimProps = { color: '#d4af37', metalness: 0.88, roughness: 0.24 };

  return (
    <group position={[0, 0.15, -10.6]}>
      {/* Threshold contact shadow */}
      <mesh position={[0, -1.48, 0.25]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.5, 1.4]} />
        <meshBasicMaterial color="#0b0c10" transparent opacity={0.38} />
      </mesh>
      <mesh position={[0, -1.49, -1.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 18]} />
        <meshStandardMaterial color="#20232b" metalness={0.35} roughness={0.52} />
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

      {/* Bright warm portal light core + additive light rays behind the mechanical doors */}
      <mesh position={[0, 0.2, -3.2]}>
        <circleGeometry args={[2.6, 32]} />
        <meshBasicMaterial color="#fff3cc" transparent opacity={0.92} />
      </mesh>
      {[-0.45, -0.18, 0.18, 0.45].map((rot, idx) => (
        <mesh key={`ray-${idx}`} position={[rot * 1.4, 0.35, -2.4]} rotation={[0, 0, rot]}>
          <planeGeometry args={[0.55, 4.4]} />
          <meshBasicMaterial
            color="#ffe9a6"
            transparent
            opacity={0.22}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
      <pointLight
        ref={chamberLightRef}
        position={[0, 0.4, -1.6]}
        intensity={2.0}
        distance={10}
        color="#ffe6a3"
      />
      <spotLight
        ref={floorSpillLightRef}
        position={[0, 1.2, -0.8]}
        angle={0.7}
        penumbra={0.8}
        intensity={2.0}
        distance={12}
        color="#ffdf94"
      />
    </group>
  );
};

const ChoreographedWorld: React.FC<{
  scrollProgressRef: React.MutableRefObject<number>;
}> = ({ scrollProgressRef }) => {
  const worldGroupRef = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLook = useMemo(() => new THREE.Vector3(), []);
  const currentLook = useMemo(() => new THREE.Vector3(0, 0, 0), []);

  useFrame((_, delta) => {
    const p = scrollProgressRef.current;
    const camT = mapScrollToCamT(p);
    samplePiecewise(CAM_POS_WAYPOINTS, camT, desiredPos);
    samplePiecewise(CAM_LOOK_WAYPOINTS, camT, desiredLook);

    const damp = 1 - Math.exp(-7 * delta);
    camera.position.lerp(desiredPos, damp);
    currentLook.lerp(desiredLook, damp);
    camera.lookAt(currentLook);

    // Keep engineering corridor & gate hidden during Hero opening (p < 0.05), always visible afterward
    if (worldGroupRef.current) {
      worldGroupRef.current.visible = p >= 0.05;
    }
  });

  return (
    <>
      <fog attach="fog" args={['#191b20', 8, 20]} />

      <hemisphereLight args={['#ffe8b8', '#2a2e38', 0.95]} />
      <directionalLight position={[0, 1.0, 5.5]} intensity={1.35} color="#ffd58a" />
      <directionalLight position={[3.5, 2.5, 3.0]} intensity={1.15} color="#ffa738" />
      <directionalLight position={[-3.5, 1.2, 2.5]} intensity={0.85} color="#9db4d4" />

      {/* Engineering Corridor + Articulated Runner + Mechanical Gate (hidden in Hero) */}
      <group ref={worldGroupRef} visible={false}>
        {/* Corridor track floor */}
        <mesh position={[0, -1.35, -5.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[10, 12]} />
          <meshStandardMaterial color="#1f222a" metalness={0.3} roughness={0.58} />
        </mesh>

        {[-1.5, 1.5].map((x) => (
          <mesh key={`rail-${x}`} position={[x, -1.32, -5.8]}>
            <boxGeometry args={[0.03, 0.03, 9.5]} />
            <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.28} />
          </mesh>
        ))}

        {[-2.0, 2.0].map((x, idx) => (
          <group key={`pylon-${x}`} position={[x, -0.2, -3.8 - idx * 2.2]}>
            <mesh>
              <boxGeometry args={[0.16, 2.4, 0.36]} />
              <meshStandardMaterial color="#252831" metalness={0.7} roughness={0.38} />
            </mesh>
            <mesh position={[x > 0 ? -0.085 : 0.085, 0.2, 0]}>
              <boxGeometry args={[0.018, 1.5, 0.05]} />
              <meshBasicMaterial color="#f2d06b" />
            </mesh>
          </group>
        ))}

        <RunnerGLBModel scrollProgressRef={scrollProgressRef} />
        <MechanicalGate3D scrollProgressRef={scrollProgressRef} />
      </group>

      <Environment resolution={64} frames={1}>
        <mesh scale={30}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshBasicMaterial side={THREE.BackSide} color="#463e32" />
        </mesh>
        <Lightformer
          form="rect"
          intensity={1.35}
          color="#ffd998"
          position={[0, 1.5, 6]}
          scale={[14, 9, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.35}
          color="#ffb347"
          position={[0, 5, 1]}
          scale={[12, 6, 1]}
          rotation={[Math.PI / 2.4, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.15}
          color="#ff9e2c"
          position={[-5, 1, 2]}
          scale={[7, 7, 1]}
          rotation={[0, Math.PI / 2.5, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.05}
          color="#c4d3e8"
          position={[5, 1, 2]}
          scale={[7, 7, 1]}
          rotation={[0, -Math.PI / 2.5, 0]}
        />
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

const SceneWakeup: React.FC<{ isVisible: boolean; isTabHidden: boolean }> = ({
  isVisible,
  isTabHidden,
}) => {
  const { invalidate, size } = useThree();
  useEffect(() => {
    if (isVisible && !isTabHidden) {
      invalidate();
    }
  }, [isVisible, isTabHidden, size.width, size.height, invalidate]);
  return null;
};

const StridesScene3D: React.FC<StridesScene3DProps> = ({
  scrollProgressRef,
  isVisible,
  isTabHidden,
  isMobile,
  onModelReady,
  onModelError,
}) => {
  const frameloop = isVisible && !isTabHidden ? 'always' : 'demand';
  const cleanupContextRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupContextRef.current?.();
    };
  }, []);

  return (
    <CanvasErrorBoundary onError={onModelError}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 3.2], fov: isMobile ? 44 : 36, near: 0.1, far: 45 }}
        frameloop={frameloop}
        gl={{ antialias: true, powerPreference: 'default', alpha: true }}
        onCreated={({ gl, invalidate }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 0.96;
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
        <SceneWakeup isVisible={isVisible} isTabHidden={isTabHidden} />
        <ChoreographedWorld scrollProgressRef={scrollProgressRef} />
        <Suspense fallback={null}>
          <StridesLogoModel
            scrollProgressRef={scrollProgressRef}
            isMobile={isMobile}
            onReady={onModelReady}
          />
        </Suspense>
      </Canvas>
    </CanvasErrorBoundary>
  );
};

export default StridesScene3D;
