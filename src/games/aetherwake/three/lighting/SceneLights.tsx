import React from 'react';
import { ArenaTheme, GraphicsQuality } from '../../types/game';
import { GRAPHICS_PRESETS } from '../../config/tuning';

interface SceneLightsProps {
  graphicsQuality: GraphicsQuality;
  theme?: ArenaTheme;
}

export const SceneLights: React.FC<SceneLightsProps> = ({ graphicsQuality, theme }) => {
  const preset = GRAPHICS_PRESETS[graphicsQuality];

  const skyColor = theme?.skyColor || '#0f172a';
  const fogColor = theme?.fogColor || '#1e293b';
  const fogNear = theme?.fogNear || 120;
  const fogFar = theme?.fogFar || 520;
  const sunColor = theme?.sunColor || '#fef3c7';
  const sunIntensity = theme?.sunIntensity ?? 1.9;
  const ambientColor = theme?.ambientColor || '#cbd5e1';
  const floorColor = theme?.floorColor || '#0f172a';

  return (
    <>
      {/* Atmosphere Fog */}
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[fogColor, fogNear, fogFar]} />

      {/* Primary Directional Sunlight */}
      <directionalLight
        position={[140, 220, 100]}
        intensity={sunIntensity}
        color={sunColor}
        castShadow={preset.shadows}
        shadow-mapSize-width={preset.shadowMapSize}
        shadow-mapSize-height={preset.shadowMapSize}
        shadow-camera-near={10}
        shadow-camera-far={650}
        shadow-camera-left={-280}
        shadow-camera-right={280}
        shadow-camera-top={280}
        shadow-camera-bottom={-280}
        shadow-bias={-0.0005}
      />

      {/* Sky / Ground Hemisphere Light */}
      <hemisphereLight
        args={[sunColor, '#334155', 0.85]}
      />

      {/* Subtle Rim / Ambient Light */}
      <ambientLight intensity={0.45} color={ambientColor} />

      {/* Distant Low Sea of Aether Clouds (Floor plane at Y = -22) */}
      <mesh position={[0, -22, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1200, 1200, 16, 16]} />
        <meshStandardMaterial
          color={floorColor}
          roughness={0.9}
          metalness={0.1}
          flatShading
        />
      </mesh>
    </>
  );
};
