import * as THREE from 'three';
import { CameraMode } from '@/lib/game/types';

export class CameraSystem {
  public camera: THREE.PerspectiveCamera;
  public mode: CameraMode = 'chase';

  // Smooth lerp targets
  private currentPos = new THREE.Vector3();
  private currentLookAt = new THREE.Vector3();
  private orbitAngle = 0;

  constructor(fov = 60, aspect = 16 / 9) {
    this.camera = new THREE.PerspectiveCamera(fov, aspect, 0.2, 4000);
    this.camera.position.set(0, 5, -12);
  }

  public setMode(mode: CameraMode) {
    this.mode = mode;
  }

  public nextMode(): CameraMode {
    const modes: CameraMode[] = ['chase', 'hood', 'cockpit', 'isometric', 'orbit'];
    const idx = modes.indexOf(this.mode);
    this.mode = modes[(idx + 1) % modes.length];
    return this.mode;
  }

  public update(
    carPos: THREE.Vector3,
    carRotY: number,
    speedMph: number,
    isDrifting: boolean,
    delta: number
  ) {
    // Dynamic Speed FOV punch for high-speed runs
    const baseFov = 58;
    const maxFov = 84;
    const absSpeed = Math.abs(speedMph);
    const targetFov = baseFov + Math.min(1.0, absSpeed / 280) * (maxFov - baseFov);
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, delta * 4);
    this.camera.updateProjectionMatrix();

    const forwardVec = new THREE.Vector3(Math.sin(carRotY), 0, Math.cos(carRotY));

    if (this.mode === 'chase') {
      // Third-Person Dynamic Chase Cam - elevated and framed for complete car visibility
      const distance = 9.4 + Math.min(2.2, (absSpeed / 200) * 2.2);
      const height = 3.6 + Math.min(1.2, (absSpeed / 200) * 1.2);

      // Camera position behind and above car
      const targetPos = new THREE.Vector3()
        .copy(carPos)
        .addScaledVector(forwardVec, -distance);
      targetPos.y += height;

      // Slight drift offset swing
      if (isDrifting) {
        targetPos.y += 0.3;
      }

      this.currentPos.lerp(targetPos, delta * 9);
      this.camera.position.copy(this.currentPos);

      // Look directly at car center with clean framing
      const lookTarget = new THREE.Vector3()
        .copy(carPos)
        .addScaledVector(forwardVec, 1.2);
      lookTarget.y += 0.65;

      this.currentLookAt.lerp(lookTarget, delta * 12);
      this.camera.lookAt(this.currentLookAt);
    } else if (this.mode === 'hood') {
      // Low Bumper / Hood Cam
      const hoodOffset = new THREE.Vector3()
        .copy(carPos)
        .addScaledVector(forwardVec, 1.2);
      hoodOffset.y += 0.85;

      this.camera.position.copy(hoodOffset);

      const lookTarget = new THREE.Vector3()
        .copy(carPos)
        .addScaledVector(forwardVec, 30);
      lookTarget.y += 0.7;
      this.camera.lookAt(lookTarget);
    } else if (this.mode === 'cockpit') {
      // Driver's Seat Interior View
      const cockpitOffset = new THREE.Vector3()
        .copy(carPos)
        .addScaledVector(forwardVec, 0.1);
      // Driver seat is on left
      const rightVec = new THREE.Vector3(Math.cos(carRotY), 0, -Math.sin(carRotY));
      cockpitOffset.addScaledVector(rightVec, -0.35);
      cockpitOffset.y += 0.78;

      this.camera.position.copy(cockpitOffset);

      const lookTarget = new THREE.Vector3()
        .copy(carPos)
        .addScaledVector(forwardVec, 25);
      lookTarget.y += 0.9;
      this.camera.lookAt(lookTarget);
    } else if (this.mode === 'isometric') {
      // High-angle Drone / Isometric View
      const targetPos = new THREE.Vector3(
        carPos.x - 22,
        carPos.y + 28,
        carPos.z - 22
      );

      this.currentPos.lerp(targetPos, delta * 4);
      this.camera.position.copy(this.currentPos);

      this.currentLookAt.lerp(carPos, delta * 8);
      this.camera.lookAt(this.currentLookAt);
    } else if (this.mode === 'orbit') {
      // 360 Turntable Orbit
      this.orbitAngle += delta * 0.7;
      const radius = 8.5;
      const ox = carPos.x + Math.sin(this.orbitAngle) * radius;
      const oz = carPos.z + Math.cos(this.orbitAngle) * radius;
      const oy = carPos.y + 2.2;

      this.camera.position.set(ox, oy, oz);
      this.camera.lookAt(carPos.x, carPos.y + 0.6, carPos.z);
    }
  }

  public resize(width: number, height: number) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
}
