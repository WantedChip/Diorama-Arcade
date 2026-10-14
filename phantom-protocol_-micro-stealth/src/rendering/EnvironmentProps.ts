import * as THREE from 'three';

/**
 * Creates realistic, high-tech server racks with blinking activity LEDs
 * for the Server Corridor and Data Vault.
 */
export function createServerRack(x: number, z: number, rotationY = 0): THREE.Group {
  const rack = new THREE.Group();
  rack.position.set(x, 0, z);
  rack.rotation.y = rotationY;

  // Main dark metal chassis
  const frameGeo = new THREE.BoxGeometry(1.0, 2.2, 0.6);
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x0f141c,
    metalness: 0.85,
    roughness: 0.35,
  });
  const frameMesh = new THREE.Mesh(frameGeo, frameMat);
  frameMesh.position.y = 1.1;
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;
  rack.add(frameMesh);

  // Front ventilated server blade bays
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x1c2430,
    metalness: 0.9,
    roughness: 0.25,
  });

  for (let i = 0; i < 7; i++) {
    const bladeGeo = new THREE.BoxGeometry(0.88, 0.22, 0.04);
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.set(0, 0.3 + i * 0.28, 0.31);
    rack.add(blade);

    // Blinking server LED arrays
    const ledCount = 4;
    for (let l = 0; l < ledCount; l++) {
      const isCyan = (i + l) % 3 === 0;
      const ledMat = new THREE.MeshBasicMaterial({
        color: isCyan ? 0x38bdf8 : 0x10b981,
      });
      const ledGeo = new THREE.PlaneGeometry(0.025, 0.025);
      const led = new THREE.Mesh(ledGeo, ledMat);
      led.position.set(-0.35 + l * 0.06, 0.3 + i * 0.28, 0.335);
      rack.add(led);
    }
  }

  // Top exhaust cooling fan mesh
  const fanGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12);
  const fanMat = new THREE.MeshStandardMaterial({ color: 0x05070a });
  const fan1 = new THREE.Mesh(fanGeo, fanMat);
  fan1.position.set(-0.25, 2.22, 0);
  const fan2 = new THREE.Mesh(fanGeo, fanMat);
  fan2.position.set(0.25, 2.22, 0);
  rack.add(fan1, fan2);

  return rack;
}

/**
 * Creates luxury modern planter boxes with architectural snake plants
 * (adds high-end realism to the executive penthouse lobby and corridors).
 */
export function createLuxuryPlanter(x: number, z: number): THREE.Group {
  const planter = new THREE.Group();
  planter.position.set(x, 0, z);

  // Brushed bronze / matte charcoal geometric planter box
  const potGeo = new THREE.BoxGeometry(0.7, 0.65, 0.7);
  const potMat = new THREE.MeshStandardMaterial({
    color: 0x1e1e24,
    metalness: 0.6,
    roughness: 0.3,
  });
  const pot = new THREE.Mesh(potGeo, potMat);
  pot.position.y = 0.325;
  pot.castShadow = true;
  planter.add(pot);

  // Soil bed
  const soilGeo = new THREE.BoxGeometry(0.64, 0.05, 0.64);
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x120e0a, roughness: 0.95 });
  const soil = new THREE.Mesh(soilGeo, soilMat);
  soil.position.y = 0.63;
  planter.add(soil);

  // Stylized vertical architectural snake plant leaves
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x14532d,
    roughness: 0.4,
    metalness: 0.1,
  });
  const leafTrimMat = new THREE.MeshStandardMaterial({
    color: 0xca8a04, // yellow variegation on leaf edge
    roughness: 0.5,
  });

  const leafOffsets = [
    { x: -0.15, z: -0.15, h: 0.9, rot: 0.2 },
    { x: 0.15, z: -0.1, h: 1.1, rot: -0.15 },
    { x: 0, z: 0.15, h: 1.0, rot: 0.3 },
    { x: -0.1, z: 0.1, h: 0.75, rot: -0.25 },
    { x: 0.1, z: 0.05, h: 0.85, rot: 0.1 },
  ];

  leafOffsets.forEach((o) => {
    const leafGeo = new THREE.ConeGeometry(0.08, o.h, 4);
    leafGeo.scale(0.3, 1, 1);
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(o.x, 0.65 + o.h / 2, o.z);
    leaf.rotation.z = o.rot;
    leaf.castShadow = true;
    planter.add(leaf);
  });

  return planter;
}
