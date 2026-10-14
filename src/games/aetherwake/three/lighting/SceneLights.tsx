import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ArenaTheme, GraphicsQuality } from '../../types/game';
import { GRAPHICS_PRESETS } from '../../config/tuning';

interface SceneLightsProps {
  graphicsQuality: GraphicsQuality;
  theme?: ArenaTheme;
}

/**
 * Procedural Gerstner Wave Aether Cloud Sea at Y = -22
 */
const AetherCloudSea: React.FC<{ theme?: ArenaTheme }> = ({ theme }) => {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSunDirection: { value: new THREE.Vector3(140, 220, 100).normalize() },
      uSunColor: { value: new THREE.Color(theme?.sunColor || '#fef3c7') },
      uTroughColor: { value: new THREE.Color(theme?.floorColor || '#0f172a') },
      uCrestColor: { value: new THREE.Color(theme?.fogColor || '#334155') },
      uFogColor: { value: new THREE.Color(theme?.fogColor || '#1e293b') },
      uFogNear: { value: theme?.fogNear || 120 },
      uFogFar: { value: theme?.fogFar || 520 },
    }),
    [theme]
  );

  useFrame(({ clock }) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  return (
    <mesh position={[0, -22, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[1200, 1200, 48, 48]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={`
          uniform float uTime;
          varying vec3 vWorldPosition;
          varying vec3 vNormal;
          varying float vWaveHeight;

          void main() {
            vNormal = normalize(normalMatrix * normal);
            vec3 pos = position;

            // Low frequency rolling swells
            float wave1 = sin(pos.x * 0.015 + uTime * 0.4) * cos(pos.y * 0.012 + uTime * 0.3) * 3.5;
            // Higher frequency turbulent mist ripples
            float wave2 = sin(pos.x * 0.045 - uTime * 0.7) * sin(pos.y * 0.038 + uTime * 0.6) * 1.2;

            pos.z += wave1 + wave2;
            vWaveHeight = pos.z;

            vec4 worldPos = modelMatrix * vec4(pos, 1.0);
            vWorldPosition = worldPos.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `}
        fragmentShader={`
          uniform vec3 uSunDirection;
          uniform vec3 uSunColor;
          uniform vec3 uTroughColor;
          uniform vec3 uCrestColor;
          uniform vec3 uFogColor;
          uniform float uFogNear;
          uniform float uFogFar;

          varying vec3 vWorldPosition;
          varying vec3 vNormal;
          varying float vWaveHeight;

          void main() {
            vec3 lightDir = normalize(uSunDirection);
            float NdotL = max(0.0, dot(vNormal, lightDir));

            float heightFactor = smoothstep(-4.0, 4.0, vWaveHeight);
            vec3 baseColor = mix(uTroughColor, uCrestColor, heightFactor);

            vec3 finalColor = baseColor + uSunColor * pow(NdotL, 2.0) * 0.45;

            float dist = length(vWorldPosition - cameraPosition);
            float fogFactor = clamp((dist - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
            finalColor = mix(finalColor, uFogColor, fogFactor);

            gl_FragColor = vec4(finalColor, 0.95);
          }
        `}
        uniforms={uniforms}
        transparent
      />
    </mesh>
  );
};

/**
 * Atmospheric Sky Dome with Rayleigh gradient and Mie sun halo
 */
const AtmosphericSkyDome: React.FC<{ theme?: ArenaTheme }> = ({ theme }) => {
  const uniforms = useMemo(
    () => ({
      uSunDirection: { value: new THREE.Vector3(140, 220, 100).normalize() },
      uSunColor: { value: new THREE.Color(theme?.sunColor || '#fef3c7') },
      uZenithColor: { value: new THREE.Color(theme?.skyColor || '#080d1a') },
      uHorizonColor: { value: new THREE.Color(theme?.fogColor || '#1e293b') },
      uNadirColor: { value: new THREE.Color(theme?.floorColor || '#0a0f1d') },
    }),
    [theme]
  );

  return (
    <mesh position={[0, 0, 0]}>
      <sphereGeometry args={[720, 32, 16]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        vertexShader={`
          varying vec3 vWorldPosition;
          void main() {
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldPosition = worldPos.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `}
        fragmentShader={`
          uniform vec3 uSunDirection;
          uniform vec3 uSunColor;
          uniform vec3 uZenithColor;
          uniform vec3 uHorizonColor;
          uniform vec3 uNadirColor;

          varying vec3 vWorldPosition;

          void main() {
            vec3 rayDir = normalize(vWorldPosition - cameraPosition);
            vec3 sunDir = normalize(uSunDirection);

            float height = rayDir.y;
            vec3 skyColor;
            if (height > 0.0) {
              skyColor = mix(uHorizonColor, uZenithColor, pow(height, 0.65));
            } else {
              skyColor = mix(uHorizonColor, uNadirColor, pow(-height, 0.85));
            }

            // Mie forward-scattering sun disc & atmospheric glare halo
            float cosTheta = max(0.0, dot(rayDir, sunDir));
            float sunHalo = pow(cosTheta, 48.0) * 0.85;
            float sunDisc = pow(cosTheta, 1024.0) * 3.0;

            vec3 finalColor = skyColor + uSunColor * (sunHalo + sunDisc);
            gl_FragColor = vec4(finalColor, 1.0);
          }
        `}
        uniforms={uniforms}
      />
    </mesh>
  );
};

export const SceneLights: React.FC<SceneLightsProps> = ({ graphicsQuality, theme }) => {
  const preset = GRAPHICS_PRESETS[graphicsQuality];

  const skyColor = theme?.skyColor || '#0f172a';
  const fogColor = theme?.fogColor || '#1e293b';
  const fogNear = theme?.fogNear || 120;
  const fogFar = theme?.fogFar || 520;
  const sunColor = theme?.sunColor || '#fef3c7';
  const sunIntensity = theme?.sunIntensity ?? 1.9;
  const ambientColor = theme?.ambientColor || '#cbd5e1';

  return (
    <>
      {/* Atmosphere Fog */}
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[fogColor, fogNear, fogFar]} />

      {/* Atmospheric Sky Dome */}
      <AtmosphericSkyDome theme={theme} />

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
      <hemisphereLight args={[sunColor, '#334155', 0.85]} />

      {/* Subtle Rim / Ambient Light */}
      <ambientLight intensity={0.45} color={ambientColor} />

      {/* Rolling Sea of Aether Clouds (Gerstner Wave dynamic floor at Y = -22) */}
      <AetherCloudSea theme={theme} />
    </>
  );
};
