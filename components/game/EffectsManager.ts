import * as THREE from 'three';

interface SmokeParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface FlameParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  startColor: THREE.Color;
  endColor: THREE.Color;
}

interface FlameSparkParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
}

export class EffectsManager {
  private scene: THREE.Scene;

  // Smoke
  private smokeParticles: SmokeParticle[] = [];
  private smokeGeo: THREE.SphereGeometry;
  private smokeMat: THREE.MeshBasicMaterial;

  // Sparks
  private sparkParticles: SparkParticle[] = [];
  private sparkGeo: THREE.BoxGeometry;
  private sparkMat: THREE.MeshBasicMaterial;

  // Exhaust Downshift Flames & Throttle Particle System
  private flameParticles: FlameParticle[] = [];
  private flameSparks: FlameSparkParticle[] = [];
  private flameGeo: THREE.ConeGeometry;
  private fireballGeo: THREE.SphereGeometry;
  private flameSparkGeo: THREE.BoxGeometry;
  private flameSparkMat: THREE.MeshBasicMaterial;
  public exhaustFlashLight: THREE.PointLight;
  private exhaustLightTimer: number = 0;

  // Skid Marks Ribbon
  private skidMarkMesh: THREE.InstancedMesh;
  private skidCount = 0;
  private readonly MAX_SKIDS = 600;
  private dummyObj = new THREE.Object3D();

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // Tire Smoke setup
    this.smokeGeo = new THREE.SphereGeometry(0.35, 6, 6);
    this.smokeMat = new THREE.MeshBasicMaterial({
      color: 0xcccccc,
      transparent: true,
      opacity: 0.35,
    });

    // Sparks setup
    this.sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    this.sparkMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.9,
    });

    // Exhaust Flame Geometry & Light
    this.flameGeo = new THREE.ConeGeometry(0.1, 0.48, 8);
    this.flameGeo.rotateX(-Math.PI / 2);

    this.fireballGeo = new THREE.SphereGeometry(0.14, 8, 8);

    this.flameSparkGeo = new THREE.BoxGeometry(0.045, 0.045, 0.09);
    this.flameSparkMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
    });

    this.exhaustFlashLight = new THREE.PointLight(0x38bdf8, 0, 14, 1.8);
    this.scene.add(this.exhaustFlashLight);

    // Persistent Tire Skid Marks using InstancedMesh
    const skidGeo = new THREE.PlaneGeometry(0.35, 0.7);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({
      color: 0x050505,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });

    this.skidMarkMesh = new THREE.InstancedMesh(skidGeo, skidMat, this.MAX_SKIDS);
    this.skidMarkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(this.skidMarkMesh);

    // Initialize all skid instances hidden underground
    for (let i = 0; i < this.MAX_SKIDS; i++) {
      this.dummyObj.position.set(0, -10, 0);
      this.dummyObj.updateMatrix();
      this.skidMarkMesh.setMatrixAt(i, this.dummyObj.matrix);
    }
    this.skidMarkMesh.instanceMatrix.needsUpdate = true;
  }

  // Lay tire skid marks under rear tires when drifting or braking hard
  public addSkidMark(
    carPos: THREE.Vector3,
    carRotY: number,
    isLeft: boolean
  ) {
    const rearOffsetZ = -1.35;
    const rearOffsetX = isLeft ? -0.98 : 0.98;

    // Transform local wheel pos to world
    const cos = Math.cos(carRotY);
    const sin = Math.sin(carRotY);
    const wx = carPos.x + rearOffsetX * cos + rearOffsetZ * sin;
    const wz = carPos.z - rearOffsetX * sin + rearOffsetZ * cos;

    const idx = this.skidCount % this.MAX_SKIDS;
    this.dummyObj.position.set(wx, 0.035, wz);
    this.dummyObj.rotation.y = carRotY;
    this.dummyObj.scale.set(1, 1, 1);
    this.dummyObj.updateMatrix();

    this.skidMarkMesh.setMatrixAt(idx, this.dummyObj.matrix);
    this.skidCount++;
    this.skidMarkMesh.instanceMatrix.needsUpdate = true;
  }

  // Emit tire smoke puffs
  public emitTireSmoke(carPos: THREE.Vector3, carRotY: number) {
    [-0.98, 0.98].forEach((wheelX) => {
      const cos = Math.cos(carRotY);
      const sin = Math.sin(carRotY);
      const wx = carPos.x + wheelX * cos - 1.35 * sin;
      const wz = carPos.z - wheelX * sin - 1.35 * cos;

      const pMesh = new THREE.Mesh(this.smokeGeo, this.smokeMat.clone());
      pMesh.position.set(wx, 0.25, wz);
      pMesh.scale.set(0.6, 0.6, 0.6);
      this.scene.add(pMesh);

      this.smokeParticles.push({
        mesh: pMesh,
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 1.5,
          0.8 + Math.random() * 1.2,
          (Math.random() - 0.5) * 1.5
        ),
        life: 0,
        maxLife: 0.6 + Math.random() * 0.4,
      });
    });
  }

  // Emit sparks on collision
  public emitCollisionSparks(pos: THREE.Vector3) {
    for (let i = 0; i < 12; i++) {
      const pMesh = new THREE.Mesh(this.sparkGeo, this.sparkMat.clone());
      pMesh.position.copy(pos);
      this.scene.add(pMesh);

      this.sparkParticles.push({
        mesh: pMesh,
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 12,
          4 + Math.random() * 8,
          (Math.random() - 0.5) * 12
        ),
        life: 0,
        maxLife: 0.35 + Math.random() * 0.3,
      });
    }
  }

  // Emit animated high-velocity exhaust flames linked to throttle input and downshifts at high RPM
  public emitExhaustFlames(
    leftTipPos: THREE.Vector3,
    rightTipPos: THREE.Vector3,
    backwardDir: THREE.Vector3,
    intensity: number = 1.0,
    throttle: number = 0,
    isDownshift: boolean = false
  ) {
    // Throttle directly modulates burst count, flame length, and particle velocity
    const throttleFactor = Math.max(0, Math.min(1.0, throttle));
    const burstCount = Math.max(3, Math.round((4 + throttleFactor * 6) * intensity));
    const tips = [leftTipPos, rightTipPos];

    // Trigger dynamic exhaust flash light (Strobes violently with throttle & downshift pop)
    this.exhaustFlashLight.position.copy(leftTipPos).add(rightTipPos).multiplyScalar(0.5);
    const isElectricBlue = Math.random() > 0.35 || isDownshift;
    this.exhaustFlashLight.color.setHex(isElectricBlue ? 0x38bdf8 : 0xf97316);
    this.exhaustFlashLight.intensity = (18 + throttleFactor * 16) * intensity;
    this.exhaustLightTimer = 0.18 + throttleFactor * 0.12;

    tips.forEach((tip) => {
      // 1. Supersonic Conical Shock-Diamond Flame Kernels
      for (let i = 0; i < burstCount; i++) {
        const startColor = isElectricBlue
          ? new THREE.Color(0x38bdf8) // Electric cyan/blue flame core
          : new THREE.Color(0xfef08a); // Hot white-yellow core
        const endColor = new THREE.Color(0xef4444); // Red/smoke edge

        const mat = new THREE.MeshBasicMaterial({
          color: startColor.clone(),
          transparent: true,
          opacity: 0.95,
          depthWrite: false,
        });

        const flameMesh = new THREE.Mesh(this.flameGeo, mat);
        flameMesh.position.copy(tip);

        // Point flame backward along car's trailing vector
        const lookPos = new THREE.Vector3().copy(tip).add(backwardDir);
        flameMesh.lookAt(lookPos);

        // Throttle elongates the flame length significantly
        const lengthMultiplier = 1.0 + throttleFactor * 1.6 + (isDownshift ? 0.6 : 0);
        const initialScale = (0.55 + Math.random() * 0.5 * intensity) * (1.0 + throttleFactor * 0.4);
        flameMesh.scale.set(
          initialScale,
          initialScale,
          initialScale * (1.2 + Math.random() * 0.8) * lengthMultiplier
        );
        this.scene.add(flameMesh);

        // Fast backward projection with throttle-linked launch speed
        const speed = (20 + Math.random() * 16) * (0.8 + intensity * 0.4) * (1.0 + throttleFactor * 0.8);
        const spreadX = (Math.random() - 0.5) * (2.2 + throttleFactor * 1.2);
        const spreadY = (Math.random() - 0.2) * (1.8 + throttleFactor * 0.8);
        const spreadZ = (Math.random() - 0.5) * (2.2 + throttleFactor * 1.2);

        const vel = new THREE.Vector3()
          .copy(backwardDir)
          .multiplyScalar(speed)
          .add(new THREE.Vector3(spreadX, spreadY, spreadZ));

        this.flameParticles.push({
          mesh: flameMesh,
          velocity: vel,
          life: 0,
          maxLife: (0.14 + Math.random() * 0.16) * (1.0 + throttleFactor * 0.5),
          startScale: initialScale,
          endScale: initialScale * 0.15,
          startColor,
          endColor,
        });
      }

      // 2. High-Velocity Incandescent Ember Sparks (Hot unburnt fuel particles sprayed rearward)
      const sparkCount = Math.round((4 + throttleFactor * 6) * intensity);
      for (let s = 0; s < sparkCount; s++) {
        const sparkMesh = new THREE.Mesh(this.flameSparkGeo, this.flameSparkMat.clone());
        sparkMesh.position.copy(tip);
        this.scene.add(sparkMesh);

        const sparkSpeed = (24 + Math.random() * 26) * (1.0 + throttleFactor * 0.6);
        const sSpreadX = (Math.random() - 0.5) * 6.0;
        const sSpreadY = 2.0 + Math.random() * 4.0;
        const sSpreadZ = (Math.random() - 0.5) * 6.0;

        const sVel = new THREE.Vector3()
          .copy(backwardDir)
          .multiplyScalar(sparkSpeed)
          .add(new THREE.Vector3(sSpreadX, sSpreadY, sSpreadZ));

        this.flameSparks.push({
          mesh: sparkMesh,
          velocity: sVel,
          life: 0,
          maxLife: 0.22 + Math.random() * 0.25,
        });
      }
    });
  }

  // Update & cull particles
  public update(delta: number) {
    // 0. Update Exhaust Flash Light
    if (this.exhaustLightTimer > 0) {
      this.exhaustLightTimer -= delta;
      if (this.exhaustLightTimer <= 0) {
        this.exhaustFlashLight.intensity = 0;
      } else {
        this.exhaustFlashLight.intensity = THREE.MathUtils.lerp(
          this.exhaustFlashLight.intensity,
          0,
          delta * 22
        );
      }
    }

    // 1. Update Exhaust Flame Particles
    for (let i = this.flameParticles.length - 1; i >= 0; i--) {
      const p = this.flameParticles[i];
      p.life += delta;
      p.mesh.position.addScaledVector(p.velocity, delta);

      const progress = p.life / p.maxLife;

      // Shrink and taper rapidly like real supersonic backfire pulses
      const scale = THREE.MathUtils.lerp(p.startScale, p.endScale, progress);
      p.mesh.scale.set(scale, scale, scale * (1.0 + progress * 0.5));

      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.color.copy(p.startColor).lerp(p.endColor, progress * 1.5);
      mat.opacity = 0.95 * (1.0 - progress);

      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        mat.dispose();
        this.flameParticles.splice(i, 1);
      }
    }

    // 2. Update Smoke
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const p = this.smokeParticles[i];
      p.life += delta;
      p.mesh.position.addScaledVector(p.velocity, delta);
      const progress = p.life / p.maxLife;

      // Expand and fade
      const scale = 0.6 + progress * 2.2;
      p.mesh.scale.set(scale, scale, scale);

      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.35 * (1.0 - progress);

      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        mat.dispose();
        this.smokeParticles.splice(i, 1);
      }
    }

    // 3. Update Exhaust Hot Ember Sparks
    for (let i = this.flameSparks.length - 1; i >= 0; i--) {
      const p = this.flameSparks[i];
      p.life += delta;
      p.velocity.y -= 14.0 * delta; // Gravity
      p.velocity.x *= 0.95; // Air drag
      p.velocity.z *= 0.95;
      p.mesh.position.addScaledVector(p.velocity, delta);

      const progress = p.life / p.maxLife;
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.95 * (1.0 - progress);

      if (p.life >= p.maxLife || p.mesh.position.y <= 0.05) {
        this.scene.remove(p.mesh);
        mat.dispose();
        this.flameSparks.splice(i, 1);
      }
    }

    // 4. Update Collision Sparks
    for (let i = this.sparkParticles.length - 1; i >= 0; i--) {
      const p = this.sparkParticles[i];
      p.life += delta;
      p.velocity.y -= 25.0 * delta; // Gravity
      p.mesh.position.addScaledVector(p.velocity, delta);

      const progress = p.life / p.maxLife;
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.9 * (1.0 - progress);

      if (p.life >= p.maxLife || p.mesh.position.y <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        mat.dispose();
        this.sparkParticles.splice(i, 1);
      }
    }
  }
}
