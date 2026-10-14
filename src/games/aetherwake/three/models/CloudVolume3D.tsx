import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CloudVolume } from '../../types/game';

interface CloudVolume3DProps {
  cloud: CloudVolume;
}

export const CloudVolume3D: React.FC<CloudVolume3DProps> = ({ cloud }) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime() * 0.15;
    // Gentle drift and pulsation
    groupRef.current.position.y = cloud.position.y + Math.sin(t + cloud.position.x) * 1.5;
  });

  const r = cloud.radius;

  return (
    <group ref={groupRef} position={[cloud.position.x, cloud.position.y, cloud.position.z]}>
      {/* Cluster of soft translucent low-poly cloud spheres */}
      <mesh position={[0, 0, 0]}>
        <dodecahedronGeometry args={[r * 0.7, 1]} />
        <meshStandardMaterial
          color="#f1f5f9"
          transparent
          opacity={0.35 * cloud.density}
          roughness={0.9}
          depthWrite={false}
          flatShading
        />
      </mesh>
      <mesh position={[r * 0.35, r * 0.15, r * 0.25]}>
        <dodecahedronGeometry args={[r * 0.55, 1]} />
        <meshStandardMaterial
          color="#e2e8f0"
          transparent
          opacity={0.32 * cloud.density}
          roughness={0.9}
          depthWrite={false}
          flatShading
        />
      </mesh>
      <mesh position={[-r * 0.38, -r * 0.1, -r * 0.2]}>
        <dodecahedronGeometry args={[r * 0.5, 1]} />
        <meshStandardMaterial
          color="#f8fafc"
          transparent
          opacity={0.3 * cloud.density}
          roughness={0.9}
          depthWrite={false}
          flatShading
        />
      </mesh>
      <mesh position={[r * 0.1, -r * 0.15, -r * 0.4]}>
        <dodecahedronGeometry args={[r * 0.6, 1]} />
        <meshStandardMaterial
          color="#f1f5f9"
          transparent
          opacity={0.32 * cloud.density}
          roughness={0.9}
          depthWrite={false}
          flatShading
        />
      </mesh>
    </group>
  );
};
