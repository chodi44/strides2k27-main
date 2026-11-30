import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { Link } from 'react-router-dom';

const RunnerClipActor: React.FC = () => {
  const { scene, animations } = useGLTF('/models/runner-small.glb');
  const { actions } = useAnimations(animations, scene);
  const floorRef = useRef<THREE.GridHelper>(null);

  useMemo(() => {
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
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
    }
  }, [actions]);

  useFrame((_, delta) => {
    // Move floor grid at STRIDE (~2.2m / ~0.8s = 2.75 m/s) to match Run_03 steps
    if (floorRef.current) {
      floorRef.current.position.z = (floorRef.current.position.z - delta * 2.75) % 1.0;
    }
  });

  return (
    <>
      <primitive object={scene} position={[0, 0, 0]} />
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.45, 24]} />
        <meshBasicMaterial color="#0b0c10" transparent opacity={0.45} />
      </mesh>
      <gridHelper ref={floorRef} args={[20, 20, '#d4af37', '#2c303a']} position={[0, 0, 0]} />
    </>
  );
};

export const RunnerPreviewPage: React.FC = () => {
  return (
    <div style={{ minHeight: '100vh', background: '#191b20', color: '#f7f5ef', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <div>
          <strong style={{ letterSpacing: '0.06em' }}>RUNNER-SMALL.GLB — STANDALONE PREVIEW</strong>
          <span style={{ marginLeft: '1rem', color: '#d0d3da', fontSize: '0.9rem' }}>
            66-joint skeleton · AnimationClip: Run_03 (1.23 MB WebP)
          </span>
        </div>
        <Link to="/" className="btn-ghost" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}>
          Back to STRIDES 2K27
        </Link>
      </div>

      <div style={{ flex: 1, minHeight: '500px' }}>
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [2.8, 1.25, 1.4], fov: 42 }}
          gl={{ antialias: true }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.08;
          }}
        >
          <color attach="background" args={['#191b20']} />
          <hemisphereLight args={['#fff8e8', '#383d4a', 1.35]} />
          <directionalLight position={[3, 4, 3]} intensity={2.2} color="#fff7e2" />
          <directionalLight position={[-3, 2, -3]} intensity={2.0} color="#f2b84b" />
          <Suspense fallback={null}>
            <RunnerClipActor />
          </Suspense>
          <Environment resolution={256} frames={1}>
            <mesh scale={20}>
              <sphereGeometry args={[1, 16, 12]} />
              <meshBasicMaterial side={THREE.BackSide} color="#58544b" />
            </mesh>
            <Lightformer form="rect" intensity={2.4} color="#fff9eb" position={[0, 2, 5]} scale={[10, 6, 1]} />
          </Environment>
          <OrbitControls target={[0, 0.88, 0]} />
        </Canvas>
      </div>
    </div>
  );
};
