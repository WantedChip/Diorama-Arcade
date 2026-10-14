import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Ship } from '../../game/simulation/Ship';

interface Ship3DProps {
  ship: Ship;
  isPlayer?: boolean;
}

export const Ship3D: React.FC<Ship3DProps> = ({ ship, isPlayer = false }) => {
  const groupRef = useRef<THREE.Group>(null);
  const propLeftRef = useRef<THREE.Mesh>(null);
  const propRightRef = useRef<THREE.Mesh>(null);
  const rudderRef = useRef<THREE.Group>(null);
  const exhaustRef = useRef<THREE.PointLight>(null);

  const theme = ship.config.visualTheme;

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    // Synchronize 3D transform with simulation state
    groupRef.current.position.set(ship.position.x, ship.position.y, ship.position.z);
    groupRef.current.rotation.set(ship.pitch, ship.yaw, ship.roll, 'YXZ');

    // Spin propellers based on speed
    const propSpeed = Math.max(2, Math.abs(ship.getSpeed()) * 2.2);
    if (propLeftRef.current) {
      propLeftRef.current.rotation.z += propSpeed * delta * 8;
    }
    if (propRightRef.current) {
      propRightRef.current.rotation.z -= propSpeed * delta * 8;
    }

    // Deflect rudder with steering
    if (rudderRef.current) {
      const targetRudderYaw = -ship.yawVelocity * 0.45;
      rudderRef.current.rotation.y = THREE.MathUtils.lerp(
        rudderRef.current.rotation.y,
        targetRudderYaw,
        0.15
      );
    }

    // Engine exhaust glow pulse
    if (exhaustRef.current) {
      const baseIntensity = ship.engineIntegrity < 50 ? 0.8 : 1.8;
      const pulse = Math.sin(Date.now() * 0.01) * 0.3;
      exhaustRef.current.intensity = Math.max(0.2, baseIntensity + pulse);
    }
  });

  return (
    <group ref={groupRef}>
      {/* --- Main Hull --- */}
      {/* Keel & Underbelly */}
      <mesh position={[0, -0.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.2, 1.4, 9.6]} />
        <meshStandardMaterial color={theme.primary} roughness={0.45} metalness={0.65} flatShading />
      </mesh>

      {/* Armored Bow Prow (Pointed Wedge pointing forward along -Z) */}
      <mesh position={[0, -0.2, -5.2]} rotation={[0, 0, 0]} castShadow receiveShadow>
        <coneGeometry args={[2.0, 3.2, 4]} />
        <meshStandardMaterial color={theme.secondary} roughness={0.35} metalness={0.75} flatShading />
      </mesh>

      {/* Upper Main Deck */}
      <mesh position={[0, 0.4, 0.2]} castShadow receiveShadow>
        <boxGeometry args={[3.6, 0.8, 8.4]} />
        <meshStandardMaterial color={theme.accent} roughness={0.7} metalness={0.2} flatShading />
      </mesh>

      {/* Armored Hull Bulwarks (Side armor plates) */}
      <mesh position={[1.85, 0.4, 0]} castShadow>
        <boxGeometry args={[0.3, 0.9, 7.8]} />
        <meshStandardMaterial color={theme.secondary} roughness={0.4} metalness={0.7} flatShading />
      </mesh>
      <mesh position={[-1.85, 0.4, 0]} castShadow>
        <boxGeometry args={[0.3, 0.9, 7.8]} />
        <meshStandardMaterial color={theme.secondary} roughness={0.4} metalness={0.7} flatShading />
      </mesh>

      {/* --- Bridge & Superstructure --- */}
      <mesh position={[0, 1.4, 0.8]} castShadow>
        <boxGeometry args={[2.0, 1.2, 3.2]} />
        <meshStandardMaterial color={theme.primary} roughness={0.5} metalness={0.6} flatShading />
      </mesh>
      {/* Observation Cupola / Skylights */}
      <mesh position={[0, 2.2, 0.8]} castShadow>
        <cylinderGeometry args={[0.7, 0.9, 0.6, 6]} />
        <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={0.4} roughness={0.2} flatShading />
      </mesh>

      {/* Forward Harpoon / Ram Mount */}
      <mesh position={[0, 0.2, -6.2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.35, 0.5, 2.0, 6]} />
        <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.9} flatShading />
      </mesh>
      {/* Harpoon Tip */}
      <mesh position={[0, 0.2, -7.3]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
        <coneGeometry args={[0.5, 1.1, 4]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.2} metalness={0.95} flatShading />
      </mesh>

      {/* --- Broadside Cannons --- */}
      {/* Starboard Cannons (Right side, +X) */}
      <group position={[1.9, 0.2, 0]}>
        <mesh position={[0, 0, -1.8]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.22, 0.3, 1.2, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.4]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.22, 0.3, 1.2, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 2.6]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.22, 0.3, 1.2, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.3} />
        </mesh>
      </group>

      {/* Port Cannons (Left side, -X) */}
      <group position={[-1.9, 0.2, 0]}>
        <mesh position={[0, 0, -1.8]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.22, 0.3, 1.2, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.4]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.22, 0.3, 1.2, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 2.6]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.22, 0.3, 1.2, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.3} />
        </mesh>
      </group>

      {/* --- Rear Engine Bay & Exhaust --- */}
      <mesh position={[0, 0.1, 4.8]} castShadow>
        <boxGeometry args={[2.6, 1.6, 1.4]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.8} flatShading />
      </mesh>
      {/* Exhaust Pipes / Lanterns */}
      <mesh position={[0.7, 0.2, 5.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.45, 0.55, 0.8, 8]} />
        <meshStandardMaterial color={theme.glow} emissive={theme.glow} emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[-0.7, 0.2, 5.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.45, 0.55, 0.8, 8]} />
        <meshStandardMaterial color={theme.glow} emissive={theme.glow} emissiveIntensity={0.8} />
      </mesh>
      <pointLight ref={exhaustRef} position={[0, 0.2, 5.8]} color={theme.glow} distance={12} intensity={1.5} />

      {/* --- Twin Propellers --- */}
      {/* Starboard Propeller */}
      <group position={[1.4, 0.1, 5.6]}>
        <mesh ref={propRightRef}>
          <boxGeometry args={[0.2, 1.8, 0.1]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
      {/* Port Propeller */}
      <group position={[-1.4, 0.1, 5.6]}>
        <mesh ref={propLeftRef}>
          <boxGeometry args={[0.2, 1.8, 0.1]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>

      {/* --- Stern Rudder --- */}
      <group ref={rudderRef} position={[0, -0.6, 5.4]}>
        <mesh position={[0, -0.6, 0.6]} castShadow>
          <boxGeometry args={[0.15, 1.4, 1.4]} />
          <meshStandardMaterial color={theme.secondary} roughness={0.4} metalness={0.7} flatShading />
        </mesh>
      </group>

      {/* Faction Flag / Banner at Stern Mast */}
      <mesh position={[0, 2.6, 3.8]}>
        <cylinderGeometry args={[0.06, 0.08, 2.6, 6]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.7} />
      </mesh>
      <mesh position={[0, 3.4, 4.4]} rotation={[0, -0.1, 0]}>
        <boxGeometry args={[0.04, 0.8, 1.2]} />
        <meshStandardMaterial color={isPlayer ? '#38bdf8' : '#ef4444'} roughness={0.6} />
      </mesh>
    </group>
  );
};
