import React from 'react';
import { ArenaLayout } from '../../types/game';

interface Island3DProps {
  island: ArenaLayout['islands'][0];
}

export const Island3D: React.FC<Island3DProps> = ({ island }) => {
  const { position, radius, height, features, colorScheme } = island;

  let topColor = '#57534e';
  let rockColor = '#3f3f46';
  let ruinColor = '#d6d3d1';

  switch (colorScheme) {
    case 'verdantRock':
      topColor = '#4d7c0f';
      rockColor = '#44403c';
      ruinColor = '#d6d3d1';
      break;
    case 'canyonCliff':
      topColor = '#854d0e';
      rockColor = '#78350f';
      ruinColor = '#e7e5e4';
      break;
    case 'volcanicBasalt':
      topColor = '#1c1917';
      rockColor = '#09090b';
      ruinColor = '#44403c';
      break;
    case 'ironCitadel':
      topColor = '#334155';
      rockColor = '#1e293b';
      ruinColor = '#64748b';
      break;
    case 'auroraCrystal':
      topColor = '#f8fafc';
      rockColor = '#1e293b';
      ruinColor = '#cbd5e1';
      break;
    default:
      topColor = '#57534e';
      rockColor = '#3f3f46';
      ruinColor = '#d6d3d1';
      break;
  }

  return (
    <group position={[position.x, position.y, position.z]}>
      {/* 1. Main Island Top Plateau */}
      <mesh position={[0, height * 0.15, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[radius * 0.95, radius, height * 0.35, 9]} />
        <meshStandardMaterial
          color={topColor}
          roughness={colorScheme === 'ironCitadel' ? 0.4 : 0.85}
          metalness={colorScheme === 'ironCitadel' ? 0.6 : 0.1}
          flatShading
        />
      </mesh>

      {/* 2. Inverted Rock Cone Underbelly (Floating Keel) */}
      <mesh position={[0, -height * 0.4, 0]} rotation={[0, 0, Math.PI]} receiveShadow castShadow>
        <coneGeometry args={[radius, height * 0.8, 8]} />
        <meshStandardMaterial
          color={rockColor}
          roughness={0.9}
          metalness={colorScheme === 'ironCitadel' ? 0.4 : 0.15}
          flatShading
        />
      </mesh>

      {/* 3. Hanging Stalactite Clusters */}
      <mesh position={[radius * 0.35, -height * 0.65, radius * 0.2]} rotation={[0, 0, Math.PI]}>
        <coneGeometry args={[radius * 0.18, height * 0.4, 5]} />
        <meshStandardMaterial color={rockColor} roughness={0.95} flatShading />
      </mesh>
      <mesh position={[-radius * 0.3, -height * 0.55, -radius * 0.25]} rotation={[0, 0, Math.PI]}>
        <coneGeometry args={[radius * 0.15, height * 0.35, 5]} />
        <meshStandardMaterial color={rockColor} roughness={0.95} flatShading />
      </mesh>

      {/* 4. Ruins Features: Pillars */}
      {features.includes('ruinPillars') && (
        <group position={[0, height * 0.32, 0]}>
          <mesh position={[radius * 0.4, 6, radius * 0.3]} castShadow>
            <cylinderGeometry args={[1.6, 2.0, 12, 6]} />
            <meshStandardMaterial color={ruinColor} roughness={0.8} flatShading />
          </mesh>
          <mesh position={[radius * 0.4, 4, -radius * 0.3]} castShadow>
            <cylinderGeometry args={[1.5, 1.8, 8, 6]} />
            <meshStandardMaterial color={ruinColor} roughness={0.8} flatShading />
          </mesh>
          <mesh position={[-radius * 0.45, 7, radius * 0.2]} castShadow>
            <cylinderGeometry args={[1.8, 2.2, 14, 6]} />
            <meshStandardMaterial color={ruinColor} roughness={0.8} flatShading />
          </mesh>
        </group>
      )}

      {/* 5. Features: Broken Arch */}
      {features.includes('brokenArch') && (
        <group position={[radius * 0.1, height * 0.32, -radius * 0.2]}>
          <mesh position={[-6, 7, 0]} castShadow>
            <boxGeometry args={[3, 14, 3]} />
            <meshStandardMaterial color={ruinColor} roughness={0.8} flatShading />
          </mesh>
          <mesh position={[6, 7, 0]} castShadow>
            <boxGeometry args={[3, 14, 3]} />
            <meshStandardMaterial color={ruinColor} roughness={0.8} flatShading />
          </mesh>
          <mesh position={[0, 14.5, 0]} rotation={[0, 0, 0.12]} castShadow>
            <boxGeometry args={[16, 2.8, 3.5]} />
            <meshStandardMaterial color={ruinColor} roughness={0.8} flatShading />
          </mesh>
        </group>
      )}

      {/* 6. Features: Crumbled Tower */}
      {features.includes('crumbledTower') && (
        <group position={[-radius * 0.25, height * 0.32, radius * 0.2]}>
          <mesh position={[0, 12, 0]} castShadow>
            <cylinderGeometry args={[5, 7, 24, 7]} />
            <meshStandardMaterial color={ruinColor} roughness={0.75} flatShading />
          </mesh>
          <mesh position={[1.5, 24.5, 1.5]} castShadow>
            <boxGeometry args={[3.5, 3, 3.5]} />
            <meshStandardMaterial color={ruinColor} roughness={0.75} flatShading />
          </mesh>
        </group>
      )}

      {/* 7. Features: Crystal Beacon */}
      {features.includes('crystalBeacon') && (
        <group position={[0, height * 0.35, 0]}>
          <mesh position={[0, 9, 0]}>
            <octahedronGeometry args={[5, 0]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={1.0}
              roughness={0.15}
              flatShading
            />
          </mesh>
          <pointLight position={[0, 9, 0]} color="#38bdf8" distance={45} intensity={2.4} />
        </group>
      )}

      {/* 8. Features: Magma Vents & Volcanic Embers */}
      {features.includes('magmaVents') && (
        <group position={[0, height * 0.33, 0]}>
          <mesh position={[radius * 0.2, 0.5, radius * 0.2]}>
            <cylinderGeometry args={[3.5, 4.0, 0.8, 6]} />
            <meshStandardMaterial
              color="#f97316"
              emissive="#ea580c"
              emissiveIntensity={1.8}
              roughness={0.3}
            />
          </mesh>
          <pointLight position={[radius * 0.2, 3, radius * 0.2]} color="#ea580c" distance={30} intensity={2.8} />

          <mesh position={[-radius * 0.25, 0.5, -radius * 0.15]}>
            <cylinderGeometry args={[2.5, 3.0, 0.8, 6]} />
            <meshStandardMaterial
              color="#ef4444"
              emissive="#dc2626"
              emissiveIntensity={1.6}
              roughness={0.3}
            />
          </mesh>
          <pointLight position={[-radius * 0.25, 2.5, -radius * 0.15]} color="#ef4444" distance={25} intensity={2.0} />
        </group>
      )}

      {/* 9. Features: Iron Citadel Fortifications */}
      {features.includes('ironCitadel') && (
        <group position={[0, height * 0.34, 0]}>
          {/* Main Armored Bunker Tower */}
          <mesh position={[0, 6, 0]} castShadow>
            <boxGeometry args={[radius * 0.45, 12, radius * 0.45]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} flatShading />
          </mesh>
          {/* Perimeter Gun Emplacement Turrets */}
          <mesh position={[radius * 0.35, 4, radius * 0.3]} castShadow>
            <cylinderGeometry args={[2.5, 3.2, 8, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[-radius * 0.35, 4, -radius * 0.3]} castShadow>
            <cylinderGeometry args={[2.5, 3.2, 8, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Signal / Spotter Mast */}
          <mesh position={[0, 16, 0]}>
            <cylinderGeometry args={[0.3, 0.5, 10, 4]} />
            <meshStandardMaterial color="#64748b" metalness={0.9} />
          </mesh>
          <pointLight position={[0, 20, 0]} color="#38bdf8" distance={25} intensity={1.8} />
        </group>
      )}

      {/* 10. Features: Grand Sky Bridge */}
      {features.includes('skyBridge') && (
        <group position={[0, height * 0.33, 0]}>
          {/* Massive horizontal arch span */}
          <mesh position={[0, 10, 0]} castShadow>
            <boxGeometry args={[radius * 1.5, 4.5, 14]} />
            <meshStandardMaterial color={ruinColor} roughness={0.7} flatShading />
          </mesh>
          {/* Twin Supporting Buttress Columns */}
          <mesh position={[-radius * 0.55, 3, 0]} castShadow>
            <boxGeometry args={[8, 12, 14]} />
            <meshStandardMaterial color={rockColor} roughness={0.85} flatShading />
          </mesh>
          <mesh position={[radius * 0.55, 3, 0]} castShadow>
            <boxGeometry args={[8, 12, 14]} />
            <meshStandardMaterial color={rockColor} roughness={0.85} flatShading />
          </mesh>
        </group>
      )}
    </group>
  );
};
