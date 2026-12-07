'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import confetti from 'canvas-confetti';
import { CarControls, CarTelemetry, GameSettings } from '@/lib/game/types';
import { SupercarModel, CAR_COLORS, CALIPER_COLORS } from './SupercarModel';
import { WorldBuilder } from './WorldBuilder';
import { CarPhysics } from './CarPhysics';
import { EffectsManager } from './EffectsManager';
import { CameraSystem } from './CameraSystem';
import { carAudio } from '@/lib/game/CarAudio';
import { recordSpeedTrapPass } from '@/lib/game/speedTraps';

interface GameCanvasProps {
  settings: GameSettings;
  onUpdateSettings: (newSettings: Partial<GameSettings>) => void;
  onTelemetryUpdate: (telemetry: CarTelemetry) => void;
  onLapCompleted?: (lapTime: number, topSpeedMph: number) => void;
  onDriftCompleted?: (score: number, maxAngle: number, maxMultiplier: number) => void;
  externalControls: CarControls;
  onCarResetRequest?: (fn: (x?: number, z?: number, rotY?: number) => void) => void;
  paused?: boolean;
  onPauseChange?: (paused: boolean) => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  settings,
  onUpdateSettings,
  onTelemetryUpdate,
  onLapCompleted,
  onDriftCompleted,
  externalControls,
  onCarResetRequest,
  paused = false,
  onPauseChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Keyboard controls state
  const keyboardControlsRef = useRef<CarControls>({
    throttle: false,
    brake: false,
    steerLeft: false,
    steerRight: false,
    handbrake: false,
    nitro: false,
  });

  // Checkpoint & Lap Timing state
  const nextCheckpointRef = useRef<number>(1);
  const currentLapTimeRef = useRef<number>(0);
  const bestLapTimeRef = useRef<number | null>(null);
  const lapCountRef = useRef<number>(0);
  const collectedCoinsRef = useRef<number>(0);
  const lastSpeedTrapRef = useRef<number | null>(null);
  const lastSpeedTrapNameRef = useRef<string | undefined>(undefined);
  const speedTrapNewRecordRef = useRef<boolean>(false);
  const speedTrapFlashTimerRef = useRef<number>(0);
  const lastSpeedTrapCheckRef = useRef<number>(0);
  const lastSpeedTrapPerTrapRef = useRef<Record<string, number>>({});
  const maxLapSpeedRef = useRef<number>(0);

  // Drift sequence tracking
  const wasDriftingRef = useRef<boolean>(false);
  const lastDriftTotalRef = useRef<number>(0);
  const activeDriftAngleRef = useRef<number>(0);
  const activeDriftMultRef = useRef<number>(1.0);

  // References to core 3D systems
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const supercarModelRef = useRef<SupercarModel | null>(null);
  const worldBuilderRef = useRef<WorldBuilder | null>(null);
  const carPhysicsRef = useRef<CarPhysics | null>(null);
  const effectsManagerRef = useRef<EffectsManager | null>(null);
  const cameraSystemRef = useRef<CameraSystem | null>(null);

  // Live state refs to prevent re-instantiating WebGL
  const settingsRef = useRef(settings);
  const externalControlsRef = useRef(externalControls);
  const onTelemetryUpdateRef = useRef(onTelemetryUpdate);
  const onUpdateSettingsRef = useRef(onUpdateSettings);
  const onLapCompletedRef = useRef(onLapCompleted);
  const onDriftCompletedRef = useRef(onDriftCompleted);
  const pausedRef = useRef(paused);
  const onPauseChangeRef = useRef(onPauseChange);

  useEffect(() => {
    settingsRef.current = settings;
    externalControlsRef.current = externalControls;
    onTelemetryUpdateRef.current = onTelemetryUpdate;
    onUpdateSettingsRef.current = onUpdateSettings;
    onLapCompletedRef.current = onLapCompleted;
    onDriftCompletedRef.current = onDriftCompleted;
    pausedRef.current = paused;
    onPauseChangeRef.current = onPauseChange;
  });

  // Reset car callback
  const handleResetCar = useCallback((x = 0, z = 20, rotY = 0) => {
    if (carPhysicsRef.current) {
      carPhysicsRef.current.reset(x, z, rotY);
    }
  }, []);

  // Expose reset callback to parent
  useEffect(() => {
    if (onCarResetRequest) {
      onCarResetRequest(handleResetCar);
    }
  }, [onCarResetRequest, handleResetCar]);

  // Sync settings changes (paint, calipers, time of day, audio, camera)
  useEffect(() => {
    if (supercarModelRef.current) {
      const c = CAR_COLORS[settings.carColorIndex] || CAR_COLORS[0];
      supercarModelRef.current.setPaintColor(c.hex, c.roughness, c.metalness, c.clearcoat);
      const cal = CALIPER_COLORS[settings.caliperColorIndex] || CALIPER_COLORS[0];
      supercarModelRef.current.setCaliperColor(cal.hex);
    }
    if (worldBuilderRef.current) {
      worldBuilderRef.current.setTimeOfDay(settings.timeOfDay);
    }
    if (cameraSystemRef.current) {
      cameraSystemRef.current.setMode(settings.cameraMode);
    }
    carAudio.setMuted(!settings.soundEnabled);
    carAudio.setVolume(settings.soundVolume);
  }, [settings]);

  // Initialize Three.js Game Loop
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const initialSettings = settingsRef.current;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera System
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const cameraSystem = new CameraSystem(60, width / height);
    cameraSystem.setMode(initialSettings.cameraMode);
    cameraSystemRef.current = cameraSystem;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    rendererRef.current = renderer;

    // 4. World Builder
    const worldBuilder = new WorldBuilder(scene);
    worldBuilder.setTimeOfDay(initialSettings.timeOfDay);
    worldBuilderRef.current = worldBuilder;

    // 5. Supercar Model
    const supercarModel = new SupercarModel();
    const initColor = CAR_COLORS[initialSettings.carColorIndex] || CAR_COLORS[0];
    supercarModel.setPaintColor(initColor.hex, initColor.roughness, initColor.metalness, initColor.clearcoat);
    const initCaliper = CALIPER_COLORS[initialSettings.caliperColorIndex] || CALIPER_COLORS[0];
    supercarModel.setCaliperColor(initCaliper.hex);
    scene.add(supercarModel.root);
    supercarModelRef.current = supercarModel;

    // 6. Physics
    const carPhysics = new CarPhysics();
    carPhysicsRef.current = carPhysics;

    // 7. Effects
    const effectsManager = new EffectsManager(scene);
    effectsManagerRef.current = effectsManager;

    // WebGL Context Lost / Restored Handlers
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      console.warn('WebGL context lost. Restoring when available...');
    };
    const handleContextRestored = () => {
      console.info('WebGL context restored.');
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', handleContextRestored, false);

    // Keyboard Listeners
    const handleKeyDown = (e: KeyboardEvent) => {
      // Initialize audio on first keypress
      carAudio.init();

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }

      const kc = keyboardControlsRef.current;
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          kc.throttle = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          kc.brake = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          kc.steerLeft = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          kc.steerRight = true;
          break;
        case 'Space':
          kc.handbrake = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
        case 'KeyN':
          kc.nitro = true;
          break;
        case 'KeyQ':
          kc.gearDown = true;
          break;
        case 'KeyE':
          kc.gearUp = true;
          break;
        case 'KeyC': {
          const nextCam = cameraSystem.nextMode();
          onUpdateSettingsRef.current({ cameraMode: nextCam });
          break;
        }
        case 'KeyL':
          onUpdateSettingsRef.current({ headlightsOn: !settingsRef.current.headlightsOn });
          break;
        case 'KeyR':
          carPhysics.reset(0, 0, 0);
          break;
        case 'KeyM':
          onUpdateSettingsRef.current({ soundEnabled: !settingsRef.current.soundEnabled });
          break;
        case 'Escape':
          onPauseChangeRef.current?.(!pausedRef.current);
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const kc = keyboardControlsRef.current;
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          kc.throttle = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          kc.brake = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          kc.steerLeft = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          kc.steerRight = false;
          break;
        case 'Space':
          kc.handbrake = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
        case 'KeyN':
          kc.nitro = false;
          break;
        case 'KeyQ':
          kc.gearDown = false;
          break;
        case 'KeyE':
          kc.gearUp = false;
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // Resize Observer
    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      cameraSystem.resize(w, h);
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    const handleFocusLoss = () => {
      keyboardControlsRef.current = {
        throttle: false,
        brake: false,
        steerLeft: false,
        steerRight: false,
        handbrake: false,
        nitro: false,
      };
    };
    window.addEventListener('blur', handleFocusLoss);
    document.addEventListener('visibilitychange', handleFocusLoss);

    // 8. Animation Loop
    let animationFrameId: number;
    let lastTime = performance.now();
    let totalElapsed = 0;

    const animate = (currentTime: number) => {
      animationFrameId = requestAnimationFrame(animate);

      // Delta capped to prevent huge step during tab switches
      const delta = Math.min(0.05, (currentTime - lastTime) / 1000);
      lastTime = currentTime;
      totalElapsed += delta;

      // Merge keyboard controls with external touch controls
      const activeControls: CarControls = {
        throttle: keyboardControlsRef.current.throttle || externalControlsRef.current.throttle,
        brake: keyboardControlsRef.current.brake || externalControlsRef.current.brake,
        steerLeft: keyboardControlsRef.current.steerLeft || externalControlsRef.current.steerLeft,
        steerRight: keyboardControlsRef.current.steerRight || externalControlsRef.current.steerRight,
        handbrake: keyboardControlsRef.current.handbrake || externalControlsRef.current.handbrake,
        nitro: keyboardControlsRef.current.nitro || externalControlsRef.current.nitro,
        gearUp: keyboardControlsRef.current.gearUp || externalControlsRef.current.gearUp,
        gearDown: keyboardControlsRef.current.gearDown || externalControlsRef.current.gearDown,
      };

      const curSettings = settingsRef.current;

      if (pausedRef.current) {
        renderer.render(scene, cameraSystem.camera);
        return;
      }

      // Update Physics
      const { collided, sparkPos, completedDriftSequence, exhaustFlame } = carPhysics.update(
        activeControls,
        worldBuilder.obstacles,
        delta,
        curSettings.manualTransmission
      );

      // Handle downshift & overrun high-RPM exhaust flame particle burst
      if (exhaustFlame && exhaustFlame.active) {
        if (exhaustFlame.isTrigger) {
          carAudio.playExhaustBackfire(exhaustFlame.intensity);
        }

        const leftTipWorld = new THREE.Vector3();
        const rightTipWorld = new THREE.Vector3();
        supercarModel.leftExhaustTip.getWorldPosition(leftTipWorld);
        supercarModel.rightExhaustTip.getWorldPosition(rightTipWorld);

        const backwardVec = new THREE.Vector3(
          -Math.sin(carPhysics.rotationY),
          0.05,
          -Math.cos(carPhysics.rotationY)
        );

        effectsManager.emitExhaustFlames(
          leftTipWorld,
          rightTipWorld,
          backwardVec,
          exhaustFlame.intensity,
          exhaustFlame.throttle,
          exhaustFlame.isDownshift
        );
      }

      // Reset keyboard paddle shift single-frame pulses
      if (keyboardControlsRef.current.gearDown) {
        keyboardControlsRef.current.gearDown = false;
      }
      if (keyboardControlsRef.current.gearUp) {
        keyboardControlsRef.current.gearUp = false;
      }

      // Handle completed drift sequence bank
      if (completedDriftSequence && onDriftCompletedRef.current) {
        onDriftCompletedRef.current(
          completedDriftSequence.score,
          completedDriftSequence.maxAngle,
          completedDriftSequence.maxMultiplier
        );
      }

      // Track peak speed during lap
      maxLapSpeedRef.current = Math.max(maxLapSpeedRef.current, Math.abs(carPhysics.speedMph));

      if (collided && sparkPos) {
        effectsManager.emitCollisionSparks(sparkPos);
      }

      // Synchronize 3D Model with Physics
      supercarModel.root.position.copy(carPhysics.position);
      supercarModel.root.rotation.y = carPhysics.rotationY;
      supercarModel.root.rotation.x = carPhysics.pitch;
      supercarModel.root.rotation.z = carPhysics.roll;

      supercarModel.update(
        carPhysics.speedMph,
        carPhysics.steeringAngle,
        activeControls.brake,
        activeControls.nitro && carPhysics.nitroFuel > 0,
        curSettings.headlightsOn,
        carPhysics.suspensionPitch,
        carPhysics.suspensionRoll,
        delta,
        exhaustFlame?.active ?? false,
        exhaustFlame?.intensity ?? 0
      );

      // Effects: Skid Marks & Smoke when drifting
      if (carPhysics.isDrifting || (activeControls.brake && carPhysics.speedMph > 20)) {
        effectsManager.addSkidMark(carPhysics.position, carPhysics.rotationY, true);
        effectsManager.addSkidMark(carPhysics.position, carPhysics.rotationY, false);
        effectsManager.emitTireSmoke(carPhysics.position, carPhysics.rotationY);
      }
      effectsManager.update(delta);

      // World Builder updates (spinning coins, light flashes)
      worldBuilder.update(totalElapsed, delta);

      // Collectibles Collision Check
      worldBuilder.collectibles.forEach((c, idx) => {
        if (!c.collected) {
          const dist = carPhysics.position.distanceTo(new THREE.Vector3(c.x, c.y, c.z));
          if (dist < 3.2) {
            c.collected = true;
            worldBuilder.collectibleMeshes[idx].visible = false;
            collectedCoinsRef.current += 1;
            carPhysics.nitroFuel = Math.min(100, carPhysics.nitroFuel + 35);
            carPhysics.driftScore += 500;
            carAudio.playCoinChime();
          }
        }
      });

      // Scattered Speed Trap Radar Checks Across the 2.6km Open World
      for (const trap of worldBuilder.speedTraps) {
        const dx = Math.abs(carPhysics.position.x - trap.x);
        const dz = Math.abs(carPhysics.position.z - trap.z);
        const insideTrap = dx < trap.width / 2 && dz < trap.depth / 2;
        const currentSpeed = Math.abs(carPhysics.speedMph);
        const lastCheck = lastSpeedTrapPerTrapRef.current[trap.id] || 0;

        if (insideTrap && currentSpeed >= 28 && totalElapsed - lastCheck > 2.5) {
          lastSpeedTrapPerTrapRef.current[trap.id] = totalElapsed;
          lastSpeedTrapRef.current = currentSpeed;
          lastSpeedTrapNameRef.current = trap.name;

          const recordResult = recordSpeedTrapPass(trap.id, trap.name, currentSpeed);
          const isRecord = recordResult.isNewTrapRecord || recordResult.isNewAllTimeRecord;
          speedTrapNewRecordRef.current = isRecord;
          speedTrapFlashTimerRef.current = 2.0;

          worldBuilder.triggerSpeedTrapFlash(trap.id);
          carAudio.playSpeedTrapSound();

          if (isRecord) {
            carAudio.playNewRecordChime();
            try {
              confetti({
                particleCount: 50,
                spread: 70,
                origin: { y: 0.3 },
                colors: ['#f59e0b', '#fbbf24', '#fde047', '#ffffff', '#06b6d4'],
              });
            } catch {
              // Ignore if canvas-confetti is not loaded
            }
          }
          break;
        }
      }

      if (speedTrapFlashTimerRef.current > 0) {
        speedTrapFlashTimerRef.current -= delta;
      }

      // Checkpoint & Lap Timing Logic
      currentLapTimeRef.current += delta;
      const targetCheckpoint = worldBuilder.checkpoints[nextCheckpointRef.current];

      if (targetCheckpoint) {
        const dx = Math.abs(carPhysics.position.x - targetCheckpoint.x);
        const dz = Math.abs(carPhysics.position.z - targetCheckpoint.z);
        if (dx < targetCheckpoint.width / 2 + 4 && dz < targetCheckpoint.depth / 2 + 4) {
          // Sector hit! Advance to next checkpoint
          nextCheckpointRef.current = (nextCheckpointRef.current + 1) % worldBuilder.checkpoints.length;

          // Completed a full lap!
          if (nextCheckpointRef.current === 1) {
            lapCountRef.current += 1;
            const lapTime = currentLapTimeRef.current;
            const topSpeed = Math.round(maxLapSpeedRef.current);
            currentLapTimeRef.current = 0;
            maxLapSpeedRef.current = 0;

            if (onLapCompletedRef.current) {
              onLapCompletedRef.current(lapTime, topSpeed);
            }

            if (!bestLapTimeRef.current || lapTime < bestLapTimeRef.current) {
              bestLapTimeRef.current = lapTime;
              // Confetti celebration for new best lap!
              try {
                confetti({
                  particleCount: 50,
                  spread: 60,
                  origin: { y: 0.6 },
                });
              } catch {
                // Ignore if canvas-confetti is not loaded
              }
            }
          }
        }
      }

      // Audio Engine Update
      carAudio.update(
        carPhysics.rpm,
        activeControls.throttle,
        carPhysics.speedMph,
        carPhysics.isDrifting,
        activeControls.nitro && carPhysics.nitroFuel > 0
      );

      // Camera Update
      cameraSystem.update(
        carPhysics.position,
        carPhysics.rotationY,
        carPhysics.speedMph,
        carPhysics.isDrifting,
        delta
      );

      // Render 3D Frame
      renderer.render(scene, cameraSystem.camera);

      // Push telemetry to React HUD
      onTelemetryUpdateRef.current(
        carPhysics.getTelemetry(
          currentLapTimeRef.current,
          bestLapTimeRef.current,
          lapCountRef.current,
          collectedCoinsRef.current,
          worldBuilder.collectibles.length,
          lastSpeedTrapRef.current,
          speedTrapFlashTimerRef.current > 0,
          lastSpeedTrapNameRef.current,
          speedTrapNewRecordRef.current
        )
      );
    };

    animationFrameId = requestAnimationFrame(animate);

    // Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('blur', handleFocusLoss);
      document.removeEventListener('visibilitychange', handleFocusLoss);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-slate-950 cursor-grab active:cursor-grabbing"
    >
      <canvas ref={canvasRef} className="block w-full h-full outline-none" />
    </div>
  );
};
