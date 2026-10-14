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
  const propLeftRef = useRef<THREE.Group>(null);
  const propRightRef = useRef<THREE.Group>(null);
  const propBlurLeftRef = useRef<THREE.Mesh>(null);
  const propBlurRightRef = useRef<THREE.Mesh>(null);
  const rudderRef = useRef<THREE.Group>(null);
  const exhaustRef = useRef<THREE.PointLight>(null);

  const portBatteryRef = useRef<THREE.Group>(null);
  const stbdBatteryRef = useRef<THREE.Group>(null);

  const theme = ship.config.visualTheme;

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    // 1. Synchronize 3D transform with simulation state, including buoyant swell
    groupRef.current.position.set(
      ship.position.x,
      ship.position.y + ship.swellOffset,
      ship.position.z
    );
    groupRef.current.rotation.set(ship.pitch, ship.yaw, ship.roll, 'YXZ');

    // 2. High-speed tri-blade propeller rotation & motion blur disc
    const speed = ship.getSpeed();
    const propSpeed = Math.max(2.5, Math.abs(speed) * 2.8);
    const rotationStep = propSpeed * delta * 8;

    if (propLeftRef.current) {
      propLeftRef.current.rotation.z += rotationStep;
    }
    if (propRightRef.current) {
      propRightRef.current.rotation.z -= rotationStep;
    }

    const blurOpacity = THREE.MathUtils.clamp((speed - 3) / 10, 0, 0.55);
    if (propBlurLeftRef.current) {
      (propBlurLeftRef.current.material as THREE.MeshBasicMaterial).opacity = blurOpacity;
    }
    if (propBlurRightRef.current) {
      (propBlurRightRef.current.material as THREE.MeshBasicMaterial).opacity = blurOpacity;
    }

    // 3. Recoiling Broadside Gun carriages
    // Elastic spring recoil curve: snaps back -0.45m on fire, then returns smoothly
    if (portBatteryRef.current) {
      const t = 0.35 - ship.portRecoilTimer;
      const recoilDist = ship.portRecoilTimer > 0
        ? -0.45 * Math.exp(-8 * t) * Math.cos(15 * t)
        : 0;
      portBatteryRef.current.position.x = recoilDist;
    }
    if (stbdBatteryRef.current) {
      const t = 0.35 - ship.stbdRecoilTimer;
      const recoilDist = ship.stbdRecoilTimer > 0
        ? 0.45 * Math.exp(-8 * t) * Math.cos(15 * t)
        : 0;
      stbdBatteryRef.current.position.x = recoilDist;
    }

    // 4. Deflect rudder with steering
    if (rudderRef.current) {
      const targetRudderYaw = -ship.yawVelocity * 0.45;
      rudderRef.current.rotation.y = THREE.MathUtils.lerp(
        rudderRef.current.rotation.y,
        targetRudderYaw,
        0.18
      );
    }

    // 5. Engine exhaust glow pulse
    if (exhaustRef.current) {
      const baseIntensity = ship.engineIntegrity < 50 ? 0.9 : 1.9;
      const pulse = Math.sin(Date.now() * 0.01) * 0.35;
      exhaustRef.current.intensity = Math.max(0.2, baseIntensity + pulse);
    }
  });

  return (
    <group ref={groupRef}>
      {/* ================================================================= */}
      {/* 1. LAYERED HULL & BULWARKS (Victorian Cladcraft)                  */}
      {/* ================================================================= */}
      {/* Lower Keel & Bilge Armor Plate (Faceted underbelly) */}
      <mesh position={[0, -0.65, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.9, 1.3, 9.4]} />
        <meshStandardMaterial color={theme.primary} roughness={0.45} metalness={0.65} flatShading />
      </mesh>

      {/* Armored Bow Prow (BUG-AW-05 FIX: pointed forward along -Z) */}
      <mesh position={[0, -0.2, -5.2]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <coneGeometry args={[2.0, 3.2, 4]} />
        <meshStandardMaterial color={theme.secondary} roughness={0.35} metalness={0.75} flatShading />
      </mesh>

      {/* Prow Reinforcement Bands (Studded iron ram hoops) */}
      <mesh position={[0, -0.2, -4.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.5, 0.08, 6, 16]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.2, -5.7]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.9, 0.07, 6, 16]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
      </mesh>

      {/* Upper Main Deck Planking */}
      <mesh position={[0, 0.35, 0.2]} castShadow receiveShadow>
        <boxGeometry args={[3.5, 0.75, 8.4]} />
        <meshStandardMaterial color={theme.accent} roughness={0.65} metalness={0.25} flatShading />
      </mesh>

      {/* Horizontal Polished Brass Rub Rails (Port & Starboard) */}
      <mesh position={[1.82, 0.0, 0.2]} castShadow>
        <boxGeometry args={[0.16, 0.18, 8.4]} />
        <meshStandardMaterial color={theme.secondary} roughness={0.25} metalness={0.85} />
      </mesh>
      <mesh position={[-1.82, 0.0, 0.2]} castShadow>
        <boxGeometry args={[0.16, 0.18, 8.4]} />
        <meshStandardMaterial color={theme.secondary} roughness={0.25} metalness={0.85} />
      </mesh>

      {/* Armored Hull Bulwarks (Side armor plates) */}
      <mesh position={[1.82, 0.45, 0]} castShadow>
        <boxGeometry args={[0.26, 0.85, 7.8]} />
        <meshStandardMaterial color={theme.secondary} roughness={0.4} metalness={0.7} flatShading />
      </mesh>
      <mesh position={[-1.82, 0.45, 0]} castShadow>
        <boxGeometry args={[0.26, 0.85, 7.8]} />
        <meshStandardMaterial color={theme.secondary} roughness={0.4} metalness={0.7} flatShading />
      </mesh>

      {/* Stamped Brass Rivet Details along Bulwark Edges */}
      {[-3.2, -2.0, -0.8, 0.4, 1.6, 2.8].map((z, idx) => (
        <React.Fragment key={`rivet_${idx}`}>
          <mesh position={[1.96, 0.75, z]}>
            <sphereGeometry args={[0.06, 6, 6]} />
            <meshStandardMaterial color={theme.secondary} metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[-1.96, 0.75, z]}>
            <sphereGeometry args={[0.06, 6, 6]} />
            <meshStandardMaterial color={theme.secondary} metalness={0.9} roughness={0.2} />
          </mesh>
        </React.Fragment>
      ))}

      {/* ================================================================= */}
      {/* 2. BRIDGE CITADEL, BOILERS & OBSERVATION CUPOLA                   */}
      {/* ================================================================= */}
      <mesh position={[0, 1.35, 0.7]} castShadow>
        <boxGeometry args={[2.0, 1.15, 3.2]} />
        <meshStandardMaterial color={theme.primary} roughness={0.5} metalness={0.65} flatShading />
      </mesh>

      {/* Bridge Faceted Cupola / Golden Lantern Observation Deck */}
      <mesh position={[0, 2.1, 0.7]} castShadow>
        <cylinderGeometry args={[0.7, 0.9, 0.55, 6]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#f59e0b"
          emissiveIntensity={0.6}
          roughness={0.2}
          flatShading
        />
      </mesh>

      {/* Twin Victorian Boiler Exhaust Funnels (Angled aft 15°) */}
      <group position={[0.55, 1.6, 2.4]} rotation={[-0.22, 0, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.22, 0.28, 1.6, 8]} />
          <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.8} />
        </mesh>
        {/* Brass Exhaust Cap */}
        <mesh position={[0, 0.82, 0]}>
          <torusGeometry args={[0.26, 0.05, 6, 12]} />
          <meshStandardMaterial color={theme.secondary} metalness={0.9} roughness={0.25} />
        </mesh>
      </group>

      <group position={[-0.55, 1.6, 2.4]} rotation={[-0.22, 0, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.22, 0.28, 1.6, 8]} />
          <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.8} />
        </mesh>
        {/* Brass Exhaust Cap */}
        <mesh position={[0, 0.82, 0]}>
          <torusGeometry args={[0.26, 0.05, 6, 12]} />
          <meshStandardMaterial color={theme.secondary} metalness={0.9} roughness={0.25} />
        </mesh>
      </group>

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

      {/* ================================================================= */}
      {/* 3. RECESSED BROADSIDE GUNPORTS & RECOILING CANNONS               */}
      {/* ================================================================= */}
      {/* Starboard Recessed Gunports (Casemates) */}
      {[-1.8, 0.4, 2.6].map((z, idx) => (
        <group key={`stbd_port_${idx}`} position={[1.86, 0.2, z]}>
          {/* Dark recessed embrasure cavity */}
          <mesh position={[-0.1, 0, 0]}>
            <boxGeometry args={[0.25, 0.55, 0.65]} />
            <meshStandardMaterial color="#0f172a" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Recoiling Starboard Battery */}
      <group ref={stbdBatteryRef} position={[1.9, 0.2, 0]}>
        {[-1.8, 0.4, 2.6].map((z, idx) => (
          <group key={`stbd_gun_${idx}`} position={[0, 0, z]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.2, 0.28, 1.25, 8]} />
              <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.3} />
            </mesh>
            {/* Brass Muzzle Flare Ring */}
            <mesh position={[0.62, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.23, 0.04, 6, 12]} />
              <meshStandardMaterial color={theme.secondary} metalness={0.85} roughness={0.25} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Port Recessed Gunports (Casemates) */}
      {[-1.8, 0.4, 2.6].map((z, idx) => (
        <group key={`port_port_${idx}`} position={[-1.86, 0.2, z]}>
          <mesh position={[0.1, 0, 0]}>
            <boxGeometry args={[0.25, 0.55, 0.65]} />
            <meshStandardMaterial color="#0f172a" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Recoiling Port Battery */}
      <group ref={portBatteryRef} position={[-1.9, 0.2, 0]}>
        {[-1.8, 0.4, 2.6].map((z, idx) => (
          <group key={`port_gun_${idx}`} position={[0, 0, z]}>
            <mesh rotation={[0, 0, -Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.2, 0.28, 1.25, 8]} />
              <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.3} />
            </mesh>
            {/* Brass Muzzle Flare Ring */}
            <mesh position={[-0.62, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.23, 0.04, 6, 12]} />
              <meshStandardMaterial color={theme.secondary} metalness={0.85} roughness={0.25} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================================================================= */}
      {/* 4. REAR ENGINE BAY, PROPELLERS & ARTICULATED RUDDER               */}
      {/* ================================================================= */}
      <mesh position={[0, 0.1, 4.8]} castShadow>
        <boxGeometry args={[2.6, 1.6, 1.4]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.8} flatShading />
      </mesh>

      {/* Exhaust Pipes / Furnace Lanterns */}
      <mesh position={[0.7, 0.2, 5.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.45, 0.55, 0.8, 8]} />
        <meshStandardMaterial color={theme.glow} emissive={theme.glow} emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[-0.7, 0.2, 5.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.45, 0.55, 0.8, 8]} />
        <meshStandardMaterial color={theme.glow} emissive={theme.glow} emissiveIntensity={0.8} />
      </mesh>
      <pointLight ref={exhaustRef} position={[0, 0.2, 5.8]} color={theme.glow} distance={12} intensity={1.5} />

      {/* --- Starboard Tri-Blade Propeller with Spinner Hub & Motion Blur --- */}
      <group position={[1.4, 0.1, 5.6]}>
        {/* Animated Propeller Hub & Blades */}
        <group ref={propRightRef}>
          {/* Spinner Hub Cone */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.24, 0.5, 8]} />
            <meshStandardMaterial color={theme.secondary} metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Blade 1 (0 rad) */}
          <mesh position={[0, 0.65, 0]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[0.18, 1.2, 0.05]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Blade 2 (120 deg) */}
          <mesh
            position={[0.56, -0.32, 0]}
            rotation={[0.25, 0, (2 * Math.PI) / 3]}
          >
            <boxGeometry args={[0.18, 1.2, 0.05]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Blade 3 (240 deg) */}
          <mesh
            position={[-0.56, -0.32, 0]}
            rotation={[0.25, 0, (4 * Math.PI) / 3]}
          >
            <boxGeometry args={[0.18, 1.2, 0.05]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>

        {/* Semi-transparent High-Speed Motion Blur Disc */}
        <mesh ref={propBlurRightRef} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.25, 1.25, 0.02, 16]} />
          <meshBasicMaterial color="#e2e8f0" transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>

      {/* --- Port Tri-Blade Propeller with Spinner Hub & Motion Blur --- */}
      <group position={[-1.4, 0.1, 5.6]}>
        <group ref={propLeftRef}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.24, 0.5, 8]} />
            <meshStandardMaterial color={theme.secondary} metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.65, 0]} rotation={[-0.25, 0, 0]}>
            <boxGeometry args={[0.18, 1.2, 0.05]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh
            position={[0.56, -0.32, 0]}
            rotation={[-0.25, 0, (2 * Math.PI) / 3]}
          >
            <boxGeometry args={[0.18, 1.2, 0.05]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh
            position={[-0.56, -0.32, 0]}
            rotation={[-0.25, 0, (4 * Math.PI) / 3]}
          >
            <boxGeometry args={[0.18, 1.2, 0.05]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>

        <mesh ref={propBlurLeftRef} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.25, 1.25, 0.02, 16]} />
          <meshBasicMaterial color="#e2e8f0" transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>

      {/* --- Articulated Stern Rudder with Mechanical Steering Yoke --- */}
      <group ref={rudderRef} position={[0, -0.6, 5.4]}>
        {/* Main Rudder Blade */}
        <mesh position={[0, -0.6, 0.6]} castShadow>
          <boxGeometry args={[0.14, 1.4, 1.3]} />
          <meshStandardMaterial color={theme.secondary} roughness={0.4} metalness={0.7} flatShading />
        </mesh>
        {/* Horizontal Steering Yoke */}
        <mesh position={[0, 0.1, 0.2]}>
          <boxGeometry args={[0.9, 0.08, 0.12]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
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
