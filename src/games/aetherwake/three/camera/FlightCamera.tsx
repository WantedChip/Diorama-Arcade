import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Ship } from '../../game/simulation/Ship';
import { CameraMode } from '../../types/game';
import { ControlState, inputManager } from '../../game/input/InputManager';
import { BattleSimulation } from '../../game/simulation/BattleSimulation';
import { useAppStore } from '../../state/appStore';

interface FlightCameraProps {
  playerShip: Ship;
  cameraMode: CameraMode;
  controls?: ControlState;
  sim?: BattleSimulation;
}

// Helper to calculate shortest angular difference in radians [-PI, PI]
function shortestAngleDiff(target: number, current: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

const PAN_RETURN_DELAY = 2.5; // seconds before camera smoothly auto-recenters after manual pan
const DEFAULT_CAM_PITCH = 0.22; // natural downward angle towards ship deck

// Pre-allocated scratch vectors to eliminate per-frame GC churn
const tempDesiredCamPos = new THREE.Vector3();
const tempDesiredTargetPos = new THREE.Vector3();

export const FlightCamera: React.FC<FlightCameraProps> = ({ playerShip, cameraMode, controls: propControls, sim }) => {
  const { camera } = useThree();
  const screenShake = useAppStore((s) => s.settings.screenShake);
  const currentPos = useRef(new THREE.Vector3(0, 45, 195));
  const currentTarget = useRef(new THREE.Vector3(0, 38, 160));

  // Absolute world-space camera viewing angle
  const camYaw = useRef<number | null>(null);
  const camPitch = useRef(DEFAULT_CAM_PITCH);

  // Manual panning tracking
  const timeSinceManualPan = useRef(999); // Start in auto-follow mode
  const isManualPanning = useRef(false);

  useFrame((_, delta) => {
    if (!playerShip) return;

    const dt = Math.min(delta, 0.1);
    // Use passed controls or getLatestSample to avoid consuming edge keys twice
    const controls = propControls || inputManager.getLatestSample();

    // 1. Initialize camera yaw to match player's starting heading on first frame
    if (camYaw.current === null) {
      camYaw.current = playerShip.yaw;
    }

    // 2. Check Arrow keys manual panning inputs
    const isPanInput = controls.camPanLeft || controls.camPanRight || controls.camPanUp || controls.camPanDown;

    if (isPanInput) {
      timeSinceManualPan.current = 0;
      isManualPanning.current = true;

      const panSpeed = 2.4; // rad/s
      if (controls.camPanLeft) {
        camYaw.current += panSpeed * dt; // pan view left
      }
      if (controls.camPanRight) {
        camYaw.current -= panSpeed * dt; // pan view right
      }
      if (controls.camPanUp) {
        camPitch.current = Math.max(camPitch.current - panSpeed * 0.7 * dt, -0.35); // tilt view up
      }
      if (controls.camPanDown) {
        camPitch.current = Math.min(camPitch.current + panSpeed * 0.7 * dt, 1.05); // tilt view down
      }
    } else {
      timeSinceManualPan.current += dt;
    }

    // 3. Quick snap / recenter camera behind ship heading with V or Home key
    if (controls.camReset) {
      camYaw.current = playerShip.yaw;
      camPitch.current = DEFAULT_CAM_PITCH;
      timeSinceManualPan.current = 999;
      isManualPanning.current = false;
    }

    // 4. Automatic camera following & Recentering after 2.5s of manual panning inactivity
    if (timeSinceManualPan.current >= PAN_RETURN_DELAY) {
      isManualPanning.current = false;

      // Smoothly return pitch to default center angle
      camPitch.current = THREE.MathUtils.lerp(camPitch.current, DEFAULT_CAM_PITCH, dt * 3.0);

      // Smoothly follow ship heading in whichever direction it turns and moves
      const yawDiff = shortestAngleDiff(playerShip.yaw, camYaw.current);
      const followSpeed = 2.8; // smooth auto-follow angular speed
      camYaw.current += yawDiff * Math.min(1.0, followSpeed * dt);
    }

    const speed = playerShip.getSpeed();

    let followDist: number;
    let baseHeight: number;
    let targetFov: number;

    if (cameraMode === 'tactical') {
      // Tactical overview perspective
      followDist = 48;
      baseHeight = 32;
      targetFov = 56;
    } else {
      // Dynamic Chase perspective
      followDist = 20 + speed * 0.18;
      baseHeight = 6.8 + speed * 0.08;
      targetFov = 50 + (speed / playerShip.config.maxSpeed) * 8;
    }

    const horizDist = followDist * Math.cos(camPitch.current);
    const vertDist = baseHeight + followDist * Math.sin(camPitch.current);

    // Camera view direction vector in XZ from camYaw (matching Three.js forward along -Z)
    // Forward along camYaw is (-sin(camYaw), -cos(camYaw))
    // Behind the ship is (+sin(camYaw), +cos(camYaw))
    const camDirX = -Math.sin(camYaw.current);
    const camDirZ = -Math.cos(camYaw.current);

    // Camera position follows the ship's 3D position (using preallocated scratch vectors)
    tempDesiredCamPos.set(
      playerShip.position.x - camDirX * horizDist,
      playerShip.position.y + Math.max(2.5, vertDist),
      playerShip.position.z - camDirZ * horizDist
    );

    // Target point is the ship itself
    tempDesiredTargetPos.set(
      playerShip.position.x,
      playerShip.position.y + 1.2,
      playerShip.position.z
    );

    // Smooth position following
    const damping = Math.min(1.0, dt * 10);
    currentPos.current.lerp(tempDesiredCamPos, damping);
    currentTarget.current.lerp(tempDesiredTargetPos, damping * 1.5);

    camera.position.copy(currentPos.current);
    camera.lookAt(currentTarget.current);

    // Dynamic Camera Trauma Shake (Broadsides, impacts, explosions)
    if (screenShake && sim && sim.cameraTrauma > 0.001) {
      const shake = sim.cameraTrauma * sim.cameraTrauma;
      const time = performance.now() * 0.035;
      const shakeX = (Math.sin(time * 1.8) + Math.cos(time * 2.7)) * 0.5 * shake * 1.6;
      const shakeY = (Math.cos(time * 2.1) + Math.sin(time * 3.1)) * 0.5 * shake * 1.2;
      const shakeZ = Math.sin(time * 2.4) * 0.5 * shake * 1.0;
      camera.position.x += shakeX;
      camera.position.y += shakeY;
      camera.position.z += shakeZ;
      camera.rotation.z += Math.sin(time * 2.9) * 0.025 * shake;
    }

    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 3.5);
      camera.updateProjectionMatrix();
    }
  });

  return null;
};
