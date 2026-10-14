import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CloudVolume } from '../../types/game';

interface CloudVolume3DProps {
  cloud: CloudVolume;
}

const customizeCloudShader = (shader: THREE.WebGLProgramParametersWithUniforms) => {
  shader.vertexShader = `
    varying vec3 vCloudWorldPos;
    varying vec3 vCloudNormal;
  ` + shader.vertexShader;

  shader.vertexShader = shader.vertexShader.replace(
    '#include <begin_vertex>',
    `
    #include <begin_vertex>
    vCloudWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
    vCloudNormal = normalize(normalMatrix * normal);
    `
  );

  shader.fragmentShader = `
    varying vec3 vCloudWorldPos;
    varying vec3 vCloudNormal;
  ` + shader.fragmentShader;

  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <dithering_fragment>',
    `
    #include <dithering_fragment>
    vec3 viewDir = normalize(cameraPosition - vCloudWorldPos);
    vec3 lightDir = normalize(vec3(140.0, 220.0, 100.0));
    float backlight = max(0.0, dot(-viewDir, lightDir));
    float rim = pow(1.0 - max(0.0, dot(viewDir, vCloudNormal)), 2.6);
    vec3 rimColor = vec3(1.0, 0.96, 0.88) * rim * (0.35 + 0.65 * pow(backlight, 2.0)) * 1.5;
    gl_FragColor.rgb += rimColor;
    `
  );
};

export const CloudVolume3D: React.FC<CloudVolume3DProps> = ({ cloud }) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime() * 0.15;
    // Gentle buoyant drift and pulsation
    groupRef.current.position.y = cloud.position.y + Math.sin(t + cloud.position.x) * 1.5;
  });

  const r = cloud.radius;

  return (
    <group ref={groupRef} position={[cloud.position.x, cloud.position.y, cloud.position.z]}>
      {/* Cluster of rim-lit translucent low-poly cloud volumes catching silver lining */}
      <mesh position={[0, 0, 0]}>
        <dodecahedronGeometry args={[r * 0.7, 1]} />
        <meshStandardMaterial
          color="#f1f5f9"
          transparent
          opacity={0.35 * cloud.density}
          roughness={0.7}
          depthWrite={false}
          flatShading
          onBeforeCompile={customizeCloudShader}
        />
      </mesh>
      <mesh position={[r * 0.35, r * 0.15, r * 0.25]}>
        <dodecahedronGeometry args={[r * 0.55, 1]} />
        <meshStandardMaterial
          color="#e2e8f0"
          transparent
          opacity={0.32 * cloud.density}
          roughness={0.7}
          depthWrite={false}
          flatShading
          onBeforeCompile={customizeCloudShader}
        />
      </mesh>
      <mesh position={[-r * 0.38, -r * 0.1, -r * 0.2]}>
        <dodecahedronGeometry args={[r * 0.5, 1]} />
        <meshStandardMaterial
          color="#f8fafc"
          transparent
          opacity={0.3 * cloud.density}
          roughness={0.7}
          depthWrite={false}
          flatShading
          onBeforeCompile={customizeCloudShader}
        />
      </mesh>
      <mesh position={[r * 0.1, -r * 0.15, -r * 0.4]}>
        <dodecahedronGeometry args={[r * 0.6, 1]} />
        <meshStandardMaterial
          color="#f1f5f9"
          transparent
          opacity={0.32 * cloud.density}
          roughness={0.7}
          depthWrite={false}
          flatShading
          onBeforeCompile={customizeCloudShader}
        />
      </mesh>
    </group>
  );
};
