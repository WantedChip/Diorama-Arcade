import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ProjectileRuntime, Vec3 } from '../../types/game';
import { BattleSimulation } from '../../game/simulation/BattleSimulation';

interface Projectile3DProps {
  sim?: BattleSimulation;
  projectiles?: ProjectileRuntime[];
  tetherLine?: { source: Vec3; target: Vec3 } | null;
}

const UP_VECTOR = new THREE.Vector3(0, 1, 0);
const MAX_CANNONBALLS = 64;
const MAX_HARPOONS = 8;
const TETHER_SEGMENTS = 12;

export const Projectile3D: React.FC<Projectile3DProps> = ({ sim, projectiles, tetherLine }) => {
  // References for direct Three.js scene graph manipulation in useFrame
  const cannonballMeshRef = useRef<THREE.InstancedMesh>(null);
  const harpoonPoolRef = useRef<THREE.Group[]>([]);
  const harpoonLightsRef = useRef<THREE.PointLight[]>([]);
  const tetherLineRef = useRef<THREE.Line>(null);

  // Reusable math objects to avoid per-frame GC allocations
  const tempMatrix = useMemo(() => new THREE.Matrix4(), []);
  const tempPosition = useMemo(() => new THREE.Vector3(), []);
  const tempRotation = useMemo(() => new THREE.Euler(), []);
  const tempQuaternion = useMemo(() => new THREE.Quaternion(), []);
  const tempScale = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const tempColor = useMemo(() => new THREE.Color(), []);
  const tempDir = useMemo(() => new THREE.Vector3(), []);

  // Tether buffer geometry positions array & memoized WebGL objects (BUG-AW-04 fix)
  const tetherPositions = useMemo(() => new Float32Array(TETHER_SEGMENTS * 3), []);
  const tetherPosAttr = useMemo(() => new THREE.BufferAttribute(tetherPositions, 3), [tetherPositions]);
  const tetherGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', tetherPosAttr);
    return geo;
  }, [tetherPosAttr]);

  const tetherMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: '#38bdf8',
        linewidth: 4,
        transparent: true,
        opacity: 0.9,
      }),
    []
  );

  const tetherLineObject = useMemo(() => {
    const line = new THREE.Line(tetherGeo, tetherMat);
    line.visible = false;
    return line;
  }, [tetherGeo, tetherMat]);

  // Clean up WebGL geometry and material on unmount
  useEffect(() => {
    return () => {
      tetherGeo.dispose();
      tetherMat.dispose();
    };
  }, [tetherGeo, tetherMat]);

  useFrame((_, delta) => {
    // 1. Resolve active projectiles & tether state from simulation or props
    const projs = sim ? sim.projectiles : (projectiles || []);
    const activeTether = sim ? sim.tetherLine : tetherLine;

    // ----------------------------------------------------
    // 2. Render Cannonballs via InstancedMesh
    // ----------------------------------------------------
    if (cannonballMeshRef.current) {
      const cannonballs = projs.filter((p) => p.active && !p.isHarpoon);
      const count = Math.min(cannonballs.length, MAX_CANNONBALLS);

      for (let i = 0; i < count; i++) {
        const p = cannonballs[i];
        tempPosition.set(p.position.x, p.position.y, p.position.z);
        // Tumble rotation for visual flair
        tempRotation.set(p.lifetime * 4, p.lifetime * 6, p.lifetime * 3);
        tempQuaternion.setFromEuler(tempRotation);
        tempScale.set(1.0, 1.0, 1.0);
        tempMatrix.compose(tempPosition, tempQuaternion, tempScale);

        cannonballMeshRef.current.setMatrixAt(i, tempMatrix);

        // Player shots: Golden amber; Enemy shots: Crimson red
        tempColor.set(p.color || (p.ownerId === 'player' ? '#fbbf24' : '#ef4444'));
        cannonballMeshRef.current.setColorAt(i, tempColor);
      }

      cannonballMeshRef.current.count = count;
      cannonballMeshRef.current.instanceMatrix.needsUpdate = true;
      if (cannonballMeshRef.current.instanceColor) {
        cannonballMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    // ----------------------------------------------------
    // 3. Render Harpoons from Group Pool
    // ----------------------------------------------------
    const harpoons = projs.filter((p) => p.active && p.isHarpoon);
    for (let i = 0; i < MAX_HARPOONS; i++) {
      const group = harpoonPoolRef.current[i];
      const light = harpoonLightsRef.current[i];
      if (!group) continue;

      if (i < harpoons.length) {
        const h = harpoons[i];
        group.visible = true;
        group.position.set(h.position.x, h.position.y, h.position.z);

        // Align harpoon longitudinal axis with velocity vector
        tempDir.set(h.velocity.x, h.velocity.y, h.velocity.z);
        if (tempDir.lengthSq() > 0.001) {
          tempDir.normalize();
          // Cylinder points up (+Y); align UP_VECTOR with velocity direction
          tempQuaternion.setFromUnitVectors(UP_VECTOR, tempDir);
          group.quaternion.copy(tempQuaternion);
        }

        if (light) {
          light.intensity = 2.5 + Math.sin(h.lifetime * 20) * 0.8;
        }
      } else {
        group.visible = false;
      }
    }

    // ----------------------------------------------------
    // 4. Render Tether Cable with Dynamic Arc Vibration
    // ----------------------------------------------------
    if (tetherLineRef.current) {
      if (activeTether) {
        tetherLineRef.current.visible = true;
        const src = activeTether.source;
        const tgt = activeTether.target;

        const geo = tetherLineRef.current.geometry as THREE.BufferGeometry;
        const time = Date.now() * 0.008;

        for (let s = 0; s < TETHER_SEGMENTS; s++) {
          const t = s / (TETHER_SEGMENTS - 1);
          // Interpolate source to target
          const lx = src.x + (tgt.x - src.x) * t;
          const ly = src.y + (tgt.y - src.y) * t;
          const lz = src.z + (tgt.z - src.z) * t;

          // Catenary gravitational sag + high frequency cable vibration
          const sag = Math.sin(t * Math.PI) * -1.8;
          const vibration = Math.sin(time + t * 12) * 0.25;

          const idx = s * 3;
          tetherPositions[idx] = lx;
          tetherPositions[idx + 1] = ly + sag + vibration;
          tetherPositions[idx + 2] = lz;
        }

        tetherPosAttr.needsUpdate = true;
      } else {
        tetherLineRef.current.visible = false;
      }
    }
  });

  return (
    <group name="projectiles_root">
      {/* 1. Instanced Cannonball Meshes */}
      <instancedMesh
        ref={cannonballMeshRef}
        args={[undefined, undefined, MAX_CANNONBALLS]}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.55, 12, 12]} />
        <meshStandardMaterial
          roughness={0.2}
          metalness={0.7}
          emissive="#fbbf24"
          emissiveIntensity={1.4}
        />
      </instancedMesh>

      {/* 2. Harpoon Pool (3D Barbed Kinetic Spear) */}
      {Array.from({ length: MAX_HARPOONS }).map((_, i) => (
        <group
          key={`harpoon_slot_${i}`}
          ref={(el) => {
            if (el) harpoonPoolRef.current[i] = el;
          }}
          visible={false}
        >
          {/* Main Heavy Steel Shaft */}
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 2.4, 8]} />
            <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.25} />
          </mesh>

          {/* Barbed Penetrating Tip (Cone + Flukes) */}
          <mesh position={[0, 1.4, 0]}>
            <coneGeometry args={[0.38, 0.9, 6]} />
            <meshStandardMaterial
              color="#0ea5e9"
              metalness={0.8}
              roughness={0.2}
              emissive="#38bdf8"
              emissiveIntensity={0.8}
            />
          </mesh>

          {/* Harpoon Barbs */}
          <mesh position={[0.22, 1.0, 0]} rotation={[0, 0, -0.6]}>
            <boxGeometry args={[0.08, 0.45, 0.12]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[-0.22, 1.0, 0]} rotation={[0, 0, 0.6]}>
            <boxGeometry args={[0.08, 0.45, 0.12]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.6} />
          </mesh>

          {/* Rear Stabilizer Fins */}
          <mesh position={[0, -1.0, 0]}>
            <boxGeometry args={[0.06, 0.5, 0.65]} />
            <meshStandardMaterial color="#334155" metalness={0.7} />
          </mesh>
          <mesh position={[0, -1.0, 0]}>
            <boxGeometry args={[0.65, 0.5, 0.06]} />
            <meshStandardMaterial color="#334155" metalness={0.7} />
          </mesh>

          {/* Glowing Tether Ring / Eyelet */}
          <mesh position={[0, -1.25, 0]}>
            <torusGeometry args={[0.18, 0.05, 6, 12]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.2} />
          </mesh>

          {/* Luminous Harpoon Head Light */}
          <pointLight
            ref={(el) => {
              if (el) harpoonLightsRef.current[i] = el;
            }}
            color="#38bdf8"
            distance={14}
            intensity={2.5}
          />
        </group>
      ))}

      {/* 3. Tether Cable Line (Memoized and cleaned up on unmount) */}
      <primitive
        ref={tetherLineRef}
        object={tetherLineObject}
      />
    </group>
  );
};
