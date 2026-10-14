import * as THREE from 'three';

export interface OperativeModel {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  lLeg: THREE.Mesh;
  rLeg: THREE.Mesh;
  lShoulder: THREE.Mesh;
  rShoulder: THREE.Mesh;
  head: THREE.Mesh;
  ringMesh: THREE.Mesh;
  materials: {
    suit: THREE.MeshStandardMaterial;
    armor: THREE.MeshStandardMaterial;
    visor: THREE.MeshBasicMaterial;
    accent: THREE.MeshBasicMaterial;
    ring: THREE.MeshBasicMaterial;
  };
  animate: (isMoving: boolean, isRunning: boolean, inVent: boolean, dt: number, elapsed: number) => void;
}

/**
 * Creates an ultra-sleek high-tech Operative model
 * featuring tactical ballistic vest, stealth harness, communications earpiece,
 * night-vision goggles/visor, shoulder pauldron accents, and stealth boots,
 * with procedural walk-cycle and sprint kinematics.
 */
export function createDetailedOperative(): OperativeModel {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  // 1. Sleek tactical stealth fabric & carbon plating
  const suitMat = new THREE.MeshStandardMaterial({
    color: 0x141820,
    roughness: 0.55,
    metalness: 0.15,
  });

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x1e2632,
    roughness: 0.35,
    metalness: 0.65,
  });

  const visorMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff, // Cyberpunk Cyan
  });

  const accentMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
  });

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.45,
  });

  // Pelvis & Lower Torso
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.24), armorMat);
  pelvis.position.y = 0.55;
  pelvis.castShadow = true;
  bodyGroup.add(pelvis);

  // Tactical belt with pouches
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.26), armorMat);
  belt.position.y = 0.64;
  bodyGroup.add(belt);

  // Chest / Ballistic Vest
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.28), armorMat);
  chest.position.y = 0.9;
  chest.castShadow = true;
  bodyGroup.add(chest);

  // Chest Armor Plate with spine channel
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.08), armorMat);
  plate.position.set(0, 0.9, 0.12);
  bodyGroup.add(plate);

  // Shoulders & Pauldrons
  const shoulderGeo = new THREE.SphereGeometry(0.1, 8, 8);
  const lShoulder = new THREE.Mesh(shoulderGeo, armorMat);
  lShoulder.position.set(-0.25, 1.05, 0);
  const rShoulder = new THREE.Mesh(shoulderGeo, armorMat);
  rShoulder.position.set(0.25, 1.05, 0);
  bodyGroup.add(lShoulder, rShoulder);

  // Head with balaclava / helmet
  const headGeo = new THREE.SphereGeometry(0.16, 16, 16);
  const head = new THREE.Mesh(headGeo, suitMat);
  head.position.y = 1.28;
  head.castShadow = true;
  bodyGroup.add(head);

  // Tactical Night-Vision Visor / HUD Bar
  const visorGeo = new THREE.BoxGeometry(0.2, 0.06, 0.14);
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 1.29, 0.11);
  bodyGroup.add(visor);

  // Visor side antenna / comms
  const antennaGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.18);
  const antenna = new THREE.Mesh(antennaGeo, armorMat);
  antenna.position.set(0.14, 1.36, -0.05);
  antenna.rotation.x = -0.3;
  bodyGroup.add(antenna);

  // Back-mounted Compact Drone / Extraction Pack
  const packGeo = new THREE.BoxGeometry(0.28, 0.35, 0.12);
  const pack = new THREE.Mesh(packGeo, armorMat);
  pack.position.set(0, 0.92, -0.16);
  pack.castShadow = true;
  bodyGroup.add(pack);

  // Drone status LED
  const droneLed = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.04), accentMat);
  droneLed.position.set(0, 1.02, -0.225);
  droneLed.rotation.y = Math.PI;
  bodyGroup.add(droneLed);

  // Legs with tactical holsters
  const legGeo = new THREE.CapsuleGeometry(0.08, 0.44, 4, 8);
  const lLeg = new THREE.Mesh(legGeo, suitMat);
  lLeg.position.set(-0.11, 0.28, 0);
  lLeg.castShadow = true;
  const rLeg = new THREE.Mesh(legGeo, suitMat);
  rLeg.position.set(0.11, 0.28, 0);
  rLeg.castShadow = true;
  bodyGroup.add(lLeg, rLeg);

  // High-grip boots
  const bootGeo = new THREE.BoxGeometry(0.13, 0.12, 0.2);
  const lBoot = new THREE.Mesh(bootGeo, armorMat);
  lBoot.position.set(0, -0.22, 0.02);
  lLeg.add(lBoot);
  const rBoot = new THREE.Mesh(bootGeo, armorMat);
  rBoot.position.set(0, -0.22, 0.02);
  rLeg.add(rBoot);

  // Tactical Selection / Position Floor Ring (soft holographic projection)
  const ringGeo = new THREE.RingGeometry(0.36, 0.42, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.025;
  group.add(ringMesh);

  const animate = (isMoving: boolean, isRunning: boolean, inVent: boolean, _dt: number, elapsed: number) => {
    if (inVent) {
      bodyGroup.position.y = -0.35;
      bodyGroup.rotation.x = 0.45;
      ringMesh.visible = false;
      return;
    }

    ringMesh.visible = true;
    ringMat.opacity = 0.35 + Math.sin(elapsed * 3.5) * 0.12;

    if (isRunning) {
      // Fast vertical bobbing and aggressive sprint forward lean
      bodyGroup.position.y = Math.abs(Math.sin(elapsed * 18)) * 0.07;
      bodyGroup.rotation.x = 0.28; // ~16 deg
      const legSwing = Math.sin(elapsed * 18) * 0.55;
      lLeg.rotation.x = legSwing;
      rLeg.rotation.x = -legSwing;
      lShoulder.rotation.x = -legSwing * 0.4;
      rShoulder.rotation.x = legSwing * 0.4;
    } else if (isMoving) {
      // Gentle walk bob and subtle stealth forward lean
      bodyGroup.position.y = Math.abs(Math.sin(elapsed * 12)) * 0.04;
      bodyGroup.rotation.x = 0.10; // ~6 deg
      const legSwing = Math.sin(elapsed * 12) * 0.35;
      lLeg.rotation.x = legSwing;
      rLeg.rotation.x = -legSwing;
      lShoulder.rotation.x = -legSwing * 0.3;
      rShoulder.rotation.x = legSwing * 0.3;
    } else {
      // Idle breathing cadence
      bodyGroup.position.y = Math.sin(elapsed * 2.2) * 0.015;
      bodyGroup.rotation.x = 0;
      lLeg.rotation.x = 0;
      rLeg.rotation.x = 0;
      lShoulder.rotation.x = 0;
      rShoulder.rotation.x = 0;
    }
  };

  return {
    group,
    bodyGroup,
    lLeg,
    rLeg,
    lShoulder,
    rShoulder,
    head,
    ringMesh,
    materials: {
      suit: suitMat,
      armor: armorMat,
      visor: visorMat,
      accent: accentMat,
      ring: ringMat,
    },
    animate,
  };
}

export interface GuardModel {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  lampMesh: THREE.Mesh;
  flashlightSpot: THREE.SpotLight;
  visorMesh: THREE.Mesh;
  visorMat: THREE.MeshBasicMaterial;
  coneMesh: THREE.Mesh;
  coneMat: THREE.Material;
  weaponMesh: THREE.Group;
  holsterGun: THREE.Mesh;
  drawnGun: THREE.Group;
  suspiciousIcon: THREE.Mesh;
  lLeg: THREE.Mesh;
  rLeg: THREE.Mesh;
  animate: (state: string, awareness: number, isMoving: boolean, dt: number, elapsed: number) => void;
}

/**
 * Creates a formidable Security Guard model with tactical armor,
 * duty helmet, flashlight emitter with volumetric cone, drawn stun taser,
 * holographic suspicion indicator, and procedural kinematic stances.
 */
export function createDetailedGuard(): GuardModel {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x1f2733,
    roughness: 0.4,
    metalness: 0.5,
  });

  const fatiguesMat = new THREE.MeshStandardMaterial({
    color: 0x121720,
    roughness: 0.7,
  });

  const visorMat = new THREE.MeshBasicMaterial({
    color: 0x06b6d4, // Cyan by default
  });

  // Guard Torso & Heavy Ballistic Plate
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.32), armorMat);
  chest.position.y = 0.94;
  chest.castShadow = true;
  bodyGroup.add(chest);

  // Heavy Helmet with Chin Guard
  const helmetGeo = new THREE.SphereGeometry(0.19, 14, 14);
  const helmet = new THREE.Mesh(helmetGeo, armorMat);
  helmet.position.y = 1.34;
  helmet.castShadow = true;
  bodyGroup.add(helmet);

  // Guard Tactical Face Shield / Visor
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.16), visorMat);
  visor.position.set(0, 1.33, 0.14);
  bodyGroup.add(visor);

  // Suspicious holographic warning icon (floating above helmet)
  const iconGeo = new THREE.OctahedronGeometry(0.12, 0);
  const iconMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, wireframe: true });
  const suspiciousIcon = new THREE.Mesh(iconGeo, iconMat);
  suspiciousIcon.position.set(0, 1.78, 0);
  suspiciousIcon.visible = false;
  group.add(suspiciousIcon);

  // Shoulders with Security Insignia
  const lShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), armorMat);
  lShoulder.position.set(-0.31, 1.1, 0);
  const rShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), armorMat);
  rShoulder.position.set(0.31, 1.1, 0);
  bodyGroup.add(lShoulder, rShoulder);

  // Heavy Duty Flashlight in right hand
  const lampGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.35, 12);
  lampGeo.rotateX(Math.PI / 2);
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9, roughness: 0.2 });
  const lampMesh = new THREE.Mesh(lampGeo, lampMat);
  lampMesh.position.set(0.32, 0.82, 0.28);
  bodyGroup.add(lampMesh);

  // SpotLight projecting from flashlight
  const flashlightSpot = new THREE.SpotLight(0x38bdf8, 5.0, 13, (55 * Math.PI) / 360, 0.45, 2.0);
  flashlightSpot.position.set(0.32, 0.85, 0.3);
  flashlightSpot.target.position.set(0.32, 0, 8);
  flashlightSpot.castShadow = true;
  flashlightSpot.shadow.mapSize.width = 512;
  flashlightSpot.shadow.mapSize.height = 512;
  flashlightSpot.shadow.bias = -0.001;
  group.add(flashlightSpot);
  group.add(flashlightSpot.target);

  // Side Holster with Stun Taser
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(-0.28, 0.68, 0.05);
  const holster = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.14), armorMat);
  weaponGroup.add(holster);
  const holsterGun = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.16, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x0a0d12 })
  );
  holsterGun.position.set(0, 0.04, 0.02);
  weaponGroup.add(holsterGun);
  bodyGroup.add(weaponGroup);

  // Drawn Stun Gun (Held forward in alert combat crouch)
  const drawnGun = new THREE.Group();
  drawnGun.position.set(0.12, 0.88, 0.42);
  const gunBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.14, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x0b0f15, metalness: 0.85, roughness: 0.2 })
  );
  drawnGun.add(gunBody);

  // Aiming laser dot beam (red)
  const laserSightGeo = new THREE.CylinderGeometry(0.008, 0.008, 5.0, 6);
  laserSightGeo.rotateX(Math.PI / 2);
  const laserSightMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.75 });
  const laserSight = new THREE.Mesh(laserSightGeo, laserSightMat);
  laserSight.position.set(0, 0.03, 2.5);
  drawnGun.add(laserSight);
  drawnGun.visible = false;
  bodyGroup.add(drawnGun);

  // Legs with tactical kneepads
  const lLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.46, 4, 8), fatiguesMat);
  lLeg.position.set(-0.13, 0.3, 0);
  lLeg.castShadow = true;
  const rLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.46, 4, 8), fatiguesMat);
  rLeg.position.set(0.13, 0.3, 0);
  rLeg.castShadow = true;
  bodyGroup.add(lLeg, rLeg);

  // Placeholder flat cone mesh (will be superseded by dynamic occluded cone in ThreeView)
  const dummyGeo = new THREE.BufferGeometry();
  const dummyMat = new THREE.MeshBasicMaterial({
    color: 0x06b6d4,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const coneMesh = new THREE.Mesh(dummyGeo, dummyMat);
  group.add(coneMesh);

  const animate = (state: string, awareness: number, isMoving: boolean, _dt: number, elapsed: number) => {
    if (state === 'alert' || state === 'activatingAlarm' || awareness >= 100) {
      // Combat crouch posture, drawn stun weapon aiming forward
      bodyGroup.position.y = -0.12;
      bodyGroup.rotation.x = 0.28; // ~16 deg combat lean
      holsterGun.visible = false;
      drawnGun.visible = true;
      suspiciousIcon.visible = false;

      if (isMoving) {
        const legSwing = Math.sin(elapsed * 14) * 0.45;
        lLeg.rotation.x = legSwing;
        rLeg.rotation.x = -legSwing;
      } else {
        lLeg.rotation.x = 0;
        rLeg.rotation.x = 0;
      }
    } else if (state === 'suspicious' || awareness >= 35) {
      // Alert search posture
      bodyGroup.position.y = Math.abs(Math.sin(elapsed * 8)) * 0.02;
      bodyGroup.rotation.x = 0.06;
      holsterGun.visible = true;
      drawnGun.visible = false;
      suspiciousIcon.visible = true;
      suspiciousIcon.position.y = 1.75 + Math.sin(elapsed * 5) * 0.06;
      suspiciousIcon.rotation.y = elapsed * 3;

      if (isMoving) {
        const legSwing = Math.sin(elapsed * 9) * 0.3;
        lLeg.rotation.x = legSwing;
        rLeg.rotation.x = -legSwing;
      } else {
        lLeg.rotation.x = 0;
        rLeg.rotation.x = 0;
      }
    } else {
      // Relaxed patrol posture
      holsterGun.visible = true;
      drawnGun.visible = false;
      suspiciousIcon.visible = false;
      bodyGroup.rotation.x = 0;

      if (isMoving) {
        bodyGroup.position.y = Math.abs(Math.sin(elapsed * 7)) * 0.03;
        const legSwing = Math.sin(elapsed * 7) * 0.25;
        lLeg.rotation.x = legSwing;
        rLeg.rotation.x = -legSwing;
      } else {
        bodyGroup.position.y = 0;
        lLeg.rotation.x = 0;
        rLeg.rotation.x = 0;
      }
    }
  };

  return {
    group,
    bodyGroup,
    lampMesh,
    flashlightSpot,
    visorMesh: visor,
    visorMat,
    coneMesh,
    coneMat: dummyMat,
    weaponMesh: weaponGroup,
    holsterGun,
    drawnGun,
    suspiciousIcon,
    lLeg,
    rLeg,
    animate,
  };
}
