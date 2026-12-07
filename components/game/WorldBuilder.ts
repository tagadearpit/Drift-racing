import * as THREE from 'three';
import { CollectibleItem, TimeOfDay } from '@/lib/game/types';

export interface WorldObstacle {
  x: number;
  z: number;
  width: number;
  depth: number;
  type: 'building' | 'barrier' | 'ramp' | 'pole';
  rampHeight?: number;
  rampAngle?: number;
}

export interface SpeedTrapZone {
  id: string;
  name: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  targetMph: number;
  direction?: 'horizontal' | 'vertical';
  flashMesh?: THREE.Mesh;
}

export class WorldBuilder {
  public scene: THREE.Scene;
  public obstacles: WorldObstacle[] = [];
  public collectibles: CollectibleItem[] = [];
  public collectibleMeshes: THREE.Group[] = [];
  public speedTrapFlashMesh?: THREE.Mesh;
  public speedTrapFlashMeshes: Map<string, { mesh: THREE.Mesh; light?: THREE.PointLight }> = new Map();

  // Lighting
  private dirLight: THREE.DirectionalLight;
  private ambientLight: THREE.AmbientLight;
  private hemiLight: THREE.HemisphereLight;
  private streetLights: THREE.PointLight[] = [];

  // 8 High-Speed Radar Traps Arranged along the 10km Super-Highway
  public speedTraps: SpeedTrapZone[] = [
    { id: 'trap-500m', name: '500m Launch Radar', x: 0, z: 500, width: 34, depth: 10, targetMph: 110, direction: 'horizontal' },
    { id: 'trap-1km', name: '1KM Acceleration Radar', x: 0, z: 1000, width: 34, depth: 10, targetMph: 160, direction: 'horizontal' },
    { id: 'trap-2km', name: '2KM High-Speed Trap', x: 0, z: 2000, width: 34, depth: 10, targetMph: 200, direction: 'horizontal' },
    { id: 'trap-3km', name: '3KM Supersonic Gate', x: 0, z: 3000, width: 34, depth: 10, targetMph: 230, direction: 'horizontal' },
    { id: 'trap-4km', name: '4KM Hyperdrive Radar', x: 0, z: 4000, width: 34, depth: 10, targetMph: 255, direction: 'horizontal' },
    { id: 'trap-4.8km', name: 'Apex Terminal Velocity Gate', x: 0, z: 4800, width: 34, depth: 10, targetMph: 280, direction: 'horizontal' },
    { id: 'trap-north-1km', name: 'Northbound 1KM Radar', x: 0, z: -1000, width: 34, depth: 10, targetMph: 170, direction: 'horizontal' },
    { id: 'trap-north-3km', name: 'Northbound 3KM Mach Gate', x: 0, z: -3000, width: 34, depth: 10, targetMph: 240, direction: 'horizontal' },
  ];

  public get speedTrapBox() {
    return this.speedTraps[0];
  }

  // Sector timing checkpoints down the 10km super-highway for complete top-speed trial runs
  public checkpoints = [
    { id: 0, x: 0, z: 0, width: 36, depth: 8, label: 'Start Gate (0m)' },
    { id: 1, x: 0, z: 1250, width: 36, depth: 8, label: 'Sector 1 (1.25km)' },
    { id: 2, x: 0, z: 2500, width: 36, depth: 8, label: 'Sector 2 (2.5km)' },
    { id: 3, x: 0, z: 3750, width: 36, depth: 8, label: 'Sector 3 (3.75km)' },
    { id: 4, x: 0, z: 4900, width: 36, depth: 8, label: 'Finish Gate (5.0km)' },
  ];

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // Base Sunlight & Sky Illumination
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e293b, 0.55);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
    this.dirLight.position.set(200, 450, 150);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 10;
    this.dirLight.shadow.camera.far = 3500;
    const d = 800;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.scene.add(this.dirLight);

    // Build the World: One Epic 10km Straight Metropolis Super-Highway!
    this.buildTerrainAndOcean();
    this.buildSingleLongHighway();
    this.buildCityFlankingCorridor();
    this.buildDistanceMilestoneGantries();
    this.buildSpeedTrapGantries();
    this.spawnHighwayCollectibles();
  }

  // 1. Vast Coastal Ocean & Highway Embankment Ground
  private buildTerrainAndOcean() {
    // Vast Ocean Surface (14,000m x 14,000m)
    const oceanGeo = new THREE.PlaneGeometry(14000, 14000, 32, 32);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.1,
      metalness: 0.8,
    });
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.position.y = -0.4;
    this.scene.add(ocean);

    // Ground Terrain Island Strip (Spans 11,000m along the highway axis)
    const islandGeo = new THREE.PlaneGeometry(1200, 11000, 16, 64);
    islandGeo.rotateX(-Math.PI / 2);
    const islandMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b, // Dark modern tarmac/slate terrain
      roughness: 0.9,
      metalness: 0.1,
    });
    const island = new THREE.Mesh(islandGeo, islandMat);
    island.position.y = -0.05;
    island.receiveShadow = true;
    this.scene.add(island);

    // Coastal sandy beaches and grassy landscape buffers flanking the highway
    [-180, 180].forEach((gx) => {
      const grassGeo = new THREE.PlaneGeometry(240, 10800);
      grassGeo.rotateX(-Math.PI / 2);
      const grassMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
      const grass = new THREE.Mesh(grassGeo, grassMat);
      grass.position.set(gx, 0.01, 0);
      grass.receiveShadow = true;
      this.scene.add(grass);
    });
  }

  // 2. The Single Long Long Road: 10,000m Straight 6-Lane Super-Highway (X = 0, Z = -5000 to +5000)
  private buildSingleLongHighway() {
    const roadWidth = 34; // 6 traffic lanes + 2 wide breakdown shoulders
    const roadLength = 10100; // 10.1 km of uninterrupted straight tarmac!

    // Main Highway Deck
    const roadGeo = new THREE.PlaneGeometry(roadWidth, roadLength);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x0a0f1d, // Premium racing asphalt
      roughness: 0.82,
      metalness: 0.15,
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.position.set(0, 0.02, 0);
    road.receiveShadow = true;
    this.scene.add(road);

    // Continuous Double Yellow Solid Centerline (X = 0)
    const yellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    [-0.3, 0.3].forEach((offX) => {
      const centerLineGeo = new THREE.PlaneGeometry(0.35, roadLength);
      centerLineGeo.rotateX(-Math.PI / 2);
      const centerLine = new THREE.Mesh(centerLineGeo, yellowMat);
      centerLine.position.set(offX, 0.04, 0);
      this.scene.add(centerLine);
    });

    // White Lane Divider Dashes (Lane 1, 2, 3 Northbound & Southbound)
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const laneOffsets = [-11.0, -5.5, 5.5, 11.0];
    const dashLength = 12;
    const dashSpacing = 24;

    for (let z = -5000; z <= 5000; z += dashSpacing) {
      laneOffsets.forEach((lx) => {
        const dashGeo = new THREE.PlaneGeometry(0.35, dashLength);
        dashGeo.rotateX(-Math.PI / 2);
        const dash = new THREE.Mesh(dashGeo, whiteMat);
        dash.position.set(lx, 0.04, z);
        this.scene.add(dash);
      });
    }

    // Red & White FIA Competition Rumble Curbs along highway shoulders
    const curbRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
    const curbWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
    const curbStep = 4.0;

    for (let z = -5000; z <= 5000; z += curbStep) {
      const isRed = Math.floor(z / curbStep) % 2 === 0;
      const cMat = isRed ? curbRedMat : curbWhiteMat;

      [-16.4, 16.4].forEach((cx) => {
        const curbGeo = new THREE.BoxGeometry(1.2, 0.18, curbStep * 0.95);
        const curb = new THREE.Mesh(curbGeo, cMat);
        curb.position.set(cx, 0.09, z);
        curb.receiveShadow = true;
        this.scene.add(curb);
      });
    }

    // Continuous Heavy Steel Safety Guardrails (X = -17.5 & X = +17.5)
    const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.25 });
    [-17.5, 17.5].forEach((rx) => {
      const railGeo = new THREE.BoxGeometry(1.2, 1.8, roadLength);
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(rx, 0.9, 0);
      rail.castShadow = true;
      rail.receiveShadow = true;
      this.scene.add(rail);

      // Register long collision barriers for side guardrails
      this.obstacles.push({
        x: rx,
        z: 0,
        width: 1.5,
        depth: roadLength + 50,
        type: 'barrier',
      });
    });

    // Terminal End Barriers (Z = -5020 & Z = +5020) with Turnaround Cushion
    [-5020, 5020].forEach((ez) => {
      const endGeo = new THREE.BoxGeometry(40, 4.0, 8.0);
      const endMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
      const endWall = new THREE.Mesh(endGeo, endMat);
      endWall.position.set(0, 2.0, ez);
      this.scene.add(endWall);

      // Yellow/Black Chevron Warning Decal on end barrier
      const chevGeo = new THREE.BoxGeometry(36, 2.5, 0.2);
      const chevMat = new THREE.MeshStandardMaterial({
        color: 0x09090b,
        emissive: 0xfacc15,
        emissiveIntensity: 0.9,
      });
      const chev = new THREE.Mesh(chevGeo, chevMat);
      chev.position.set(0, 2.0, ez + (ez > 0 ? -4.1 : 4.1));
      this.scene.add(chev);

      this.obstacles.push({
        x: 0,
        z: ez,
        width: 42,
        depth: 9,
        type: 'barrier',
      });
    });

    // Modern Curved Highway Street Lamps every 60m along both sides
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 });
    for (let z = -4900; z <= 4900; z += 65) {
      [-18.5, 18.5].forEach((lx) => {
        const isLeft = lx < 0;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 9.5, 8), lampMat);
        pole.position.set(lx, 4.75, z);
        this.scene.add(pole);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(isLeft ? 3.5 : -3.5, 0.16, 0.16), lampMat);
        arm.position.set(lx + (isLeft ? 1.75 : -1.75), 9.4, z);
        this.scene.add(arm);

        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        bulb.position.set(lx + (isLeft ? 3.2 : -3.2), 9.2, z);
        this.scene.add(bulb);

        // Add to nighttime lighting array
        if (Math.abs(z) % 130 === 0) {
          const pl = new THREE.PointLight(0xfff7ed, 1.2, 45);
          pl.position.set(bulb.position.x, 9.0, z);
          this.scene.add(pl);
          this.streetLights.push(pl);
        }
      });
    }
  }

  // 3. Dense Metropolis Skyline Flanking Both Sides of the 10km Highway
  private buildCityFlankingCorridor() {
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 });

    // Distinctive building colors and glowing neon window bands
    const buildingPalettes = [
      { body: 0x0f172a, win: 0x38bdf8, name: 'APEX TOWER' },
      { body: 0x18181b, win: 0x67e8f9, name: 'CYBER METROPOLIS' },
      { body: 0x1e293b, win: 0xfacc15, name: 'HYPERION CORP' },
      { body: 0x090d16, win: 0xa855f7, name: 'TITAN LABS' },
      { body: 0x334155, win: 0x4ade80, name: 'QUANTUM REACH' },
      { body: 0x0f172a, win: 0xec4899, name: 'NEO VELOCITY' },
    ];

    // Array of 96 skyscrapers safely set back at X <= -26 and X >= +26
    const towers: { x: number; z: number; w: number; d: number; h: number; palIdx: number; spire: boolean; billboard?: string }[] = [];

    // Dense corridor of skyscrapers from Z = -4500 to Z = +4500
    for (let z = -4500; z <= 4500; z += 95) {
      const palIdx = Math.floor(Math.abs(z / 95)) % buildingPalettes.length;
      const heightL = 70 + ((Math.abs(z * 13) % 90));
      const heightR = 75 + ((Math.abs(z * 17) % 85));

      // Left City District (X: -36 to -110)
      towers.push({
        x: -36 - (Math.abs(z % 30)),
        z,
        w: 24 + (Math.abs(z % 10)),
        d: 28,
        h: heightL,
        palIdx,
        spire: z % 190 === 0,
        billboard: z % 285 === 0 ? buildingPalettes[palIdx].name : undefined,
      });

      // Right City District (X: +36 to +110)
      towers.push({
        x: 36 + (Math.abs(z % 30)),
        z: z + 25,
        w: 26,
        d: 26 + (Math.abs(z % 8)),
        h: heightR,
        palIdx: (palIdx + 2) % buildingPalettes.length,
        spire: (z + 25) % 190 === 0,
        billboard: (z + 25) % 285 === 0 ? buildingPalettes[(palIdx + 2) % buildingPalettes.length].name : undefined,
      });
    }

    towers.forEach((t) => {
      const pal = buildingPalettes[t.palIdx];
      const group = new THREE.Group();
      group.position.set(t.x, t.h / 2, t.z);

      // Main structural glass volume
      const bGeo = new THREE.BoxGeometry(t.w, t.h, t.d);
      const bMat = new THREE.MeshStandardMaterial({
        color: pal.body,
        roughness: 0.22,
        metalness: 0.85,
      });
      const bMesh = new THREE.Mesh(bGeo, bMat);
      bMesh.castShadow = true;
      bMesh.receiveShadow = true;
      group.add(bMesh);

      // Neon Rooftop Crown
      const crownGeo = new THREE.BoxGeometry(t.w * 0.9, 2.5, t.d * 0.9);
      const crownMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: pal.win,
        emissiveIntensity: 0.8,
      });
      const crown = new THREE.Mesh(crownGeo, crownMat);
      crown.position.y = t.h / 2 + 1.25;
      group.add(crown);

      // Rooftop Spire with Aviation Beacon
      if (t.spire) {
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.5, 16, 8), metalMat);
        spire.position.y = t.h / 2 + 8.5;
        group.add(spire);

        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        beacon.position.y = t.h / 2 + 16.2;
        group.add(beacon);
      }

      // Neon Billboard facing highway
      if (t.billboard) {
        const board = new THREE.Mesh(
          new THREE.BoxGeometry(t.w * 0.75, 3.2, 0.4),
          new THREE.MeshStandardMaterial({ color: 0x090d16, emissive: pal.win, emissiveIntensity: 1.4 })
        );
        // Face towards the center highway (X = 0)
        board.position.set(0, t.h / 2 + 3.8, (t.x < 0 ? 1 : -1) * (t.d / 2));
        group.add(board);
      }

      // Horizontal Glowing Window Louvers
      const windowLevels = Math.floor(t.h / 7.0);
      const winMat = new THREE.MeshBasicMaterial({ color: pal.win });
      for (let w = 1; w < windowLevels; w++) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.15, 1.8, t.d * 0.9), winMat);
        band.position.y = -t.h / 2 + 7.0 + w * 6.5;
        group.add(band);
      }

      this.scene.add(group);

      // Register collision box safely outside the road
      this.obstacles.push({
        x: t.x,
        z: t.z,
        width: t.w + 1.5,
        depth: t.d + 1.5,
        type: 'building',
      });
    });

    // High-Altitude Futuristic Glass Skybridges Spanning Across the Highway at Height 26m
    [500, 1500, 2500, 3500, 4500, -1000, -2500, -4000].forEach((sbZ) => {
      const bridge = new THREE.Mesh(
        new THREE.BoxGeometry(75, 4.2, 6.5),
        new THREE.MeshStandardMaterial({
          color: 0x0284c7,
          transparent: true,
          opacity: 0.65,
          roughness: 0.1,
          metalness: 0.9,
        })
      );
      // At height 26m: comfortably clearance above the highway
      bridge.position.set(0, 26, sbZ);
      this.scene.add(bridge);
    });

    // 48 Distant Silhouette Skyscrapers along the horizon
    [-450, 450].forEach((hx) => {
      for (let hz = -4800; hz <= 4800; hz += 220) {
        const dH = 140 + (Math.abs(hz % 100));
        const dMat = new THREE.MeshStandardMaterial({
          color: 0x090d16,
          roughness: 0.6,
          metalness: 0.7,
          emissive: 0x0284c7,
          emissiveIntensity: 0.2,
        });
        const distTower = new THREE.Mesh(new THREE.BoxGeometry(50, dH, 50), dMat);
        distTower.position.set(hx + (Math.abs(hz % 60)), dH / 2, hz);
        this.scene.add(distTower);
      }
    });
  }

  // 4. Overhead Distance Milestone Gantries (START, 500m, 1KM, 2KM, 3KM, 4KM, 5KM MAX SPEED)
  private buildDistanceMilestoneGantries() {
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.3 });
    const signBoardMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.4 }); // Highway green
    const textMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const milestones = [
      { z: 0, label: '0M · START · 10KM SUPER-HIGHWAY', sub: 'FLOOR IT TO TEST MAXIMUM SPEED' },
      { z: 500, label: '500 METERS · ACCELERATION SECTOR', sub: 'NITRO BOOST ON [SHIFT] / [N]' },
      { z: 1000, label: '1,000 METERS (1 KM) · HIGH SPEED CORRIDOR', sub: 'EXCEEDING 160+ MPH' },
      { z: 2000, label: '2,000 METERS (2 KM) · MACH ZONE', sub: '200+ MPH VELOCITY CHECK' },
      { z: 3000, label: '3,000 METERS (3 KM) · SUPERSONIC RUNWAY', sub: '230+ MPH AERODYNAMICS' },
      { z: 4000, label: '4,000 METERS (4 KM) · HYPERDRIVE SECTOR', sub: '255+ MPH TOP SPEED RUN' },
      { z: 4850, label: '4,850 METERS · MAXIMUM TERMINAL SPEED', sub: 'BRAKE ZONE AHEAD' },
    ];

    milestones.forEach((ms) => {
      const gGroup = new THREE.Group();
      gGroup.position.set(0, 0, ms.z);

      const span = 36;
      // Left and Right Truss Towers
      [-span / 2 + 1, span / 2 - 1].forEach((tx) => {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(1.2, 9.5, 1.2), metalMat);
        tower.position.set(tx, 4.75, 0);
        gGroup.add(tower);
      });

      // Overhead Heavy Steel Bridge Beam
      const beam = new THREE.Mesh(new THREE.BoxGeometry(span, 1.4, 1.2), metalMat);
      beam.position.set(0, 8.8, 0);
      gGroup.add(beam);

      // Large Green Highway Overhead Signboard
      const board = new THREE.Mesh(new THREE.BoxGeometry(28, 2.6, 0.25), signBoardMat);
      board.position.set(0, 8.2, 0.7);
      gGroup.add(board);

      // White Border on Signboard
      const border = new THREE.Mesh(new THREE.BoxGeometry(28.2, 2.8, 0.05), textMat);
      border.position.set(0, 8.2, 0.65);
      gGroup.add(border);

      // Glowing LED Indicator Band on top
      const ledBand = new THREE.Mesh(
        new THREE.PlaneGeometry(27, 0.35),
        new THREE.MeshBasicMaterial({ color: 0x22c55e })
      );
      ledBand.position.set(0, 9.4, 0.85);
      gGroup.add(ledBand);

      this.scene.add(gGroup);
    });
  }

  // 5. 3D Speed Trap Radar Gantries Positioned Over the Highway
  private buildSpeedTrapGantries() {
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.3 });
    const towerGeo = new THREE.BoxGeometry(1.2, 8.5, 1.2);
    const cameraMat = new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.8, roughness: 0.2 });
    const stripeYellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const stripeBlackMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
    const lensMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const sensorWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    this.speedTraps.forEach((trap, trapIdx) => {
      const gantryGroup = new THREE.Group();
      gantryGroup.position.set(trap.x, 0, trap.z);

      const span = 35; // Spans entire 34m highway

      // Left & Right Support Towers outside traffic lanes
      const towerL = new THREE.Mesh(towerGeo, metalMat);
      towerL.position.set(-span / 2 + 1.2, 4.25, 0);
      gantryGroup.add(towerL);

      const towerR = new THREE.Mesh(towerGeo, metalMat);
      towerR.position.set(span / 2 - 1.2, 4.25, 0);
      gantryGroup.add(towerR);

      // Overhead Heavy Steel Bridge Beam
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(span, 1.6, 1.4), metalMat);
      bridge.position.set(0, 7.8, 0);
      gantryGroup.add(bridge);

      // Yellow & Black Chevron Warning Stripes on Bridge Face
      const stripeCount = Math.floor(span / 2.0);
      for (let s = 0; s < stripeCount; s++) {
        const stripe = new THREE.Mesh(
          new THREE.PlaneGeometry(1.0, 0.45),
          s % 2 === 0 ? stripeYellowMat : stripeBlackMat
        );
        stripe.position.set(-span / 2 + 1.5 + s * 2.0, 7.8, 0.72);
        gantryGroup.add(stripe);
      }

      // Digital Overhead LED Matrix Speed Sign
      const ledSign = new THREE.Mesh(
        new THREE.BoxGeometry(22, 1.5, 0.25),
        new THREE.MeshStandardMaterial({ color: 0x030712, emissive: 0x0284c7, emissiveIntensity: 0.8 })
      );
      ledSign.position.set(0, 9.2, 0);
      gantryGroup.add(ledSign);

      // 4 Radar Speed Camera Pods (Covering all lanes)
      [-10, -3.5, 3.5, 10].forEach((cx) => {
        const camPod = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 1.2), cameraMat);
        camPod.position.set(cx, 6.8, 0);
        gantryGroup.add(camPod);

        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.3, 12), lensMat);
        lens.rotateX(Math.PI / 2);
        lens.position.set(cx, 6.8, 0.65);
        gantryGroup.add(lens);
      });

      // Dual Xenon High-Luminance Strobe Flash Panel
      const flashGeo = new THREE.BoxGeometry(4.5, 0.9, 0.2);
      const flashMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
      const flashMesh = new THREE.Mesh(flashGeo, flashMat);
      flashMesh.position.set(0, 7.0, 0.72);
      gantryGroup.add(flashMesh);

      // Strobe PointLight in 3D Scene
      const flashLight = new THREE.PointLight(0xffffff, 0, 50);
      flashLight.position.set(trap.x, 7.2, trap.z);
      this.scene.add(flashLight);

      this.speedTrapFlashMeshes.set(trap.id, { mesh: flashMesh, light: flashLight });
      if (trapIdx === 0) {
        this.speedTrapFlashMesh = flashMesh;
      }

      // Asphalt Road Sensor Markings (White speed calibration grid on pavement)
      for (let l = -3; l <= 3; l += 2) {
        const sensorLine = new THREE.Mesh(new THREE.PlaneGeometry(span - 4, 0.35), sensorWhiteMat);
        sensorLine.rotateX(-Math.PI / 2);
        sensorLine.position.set(0, 0.03, l);
        gantryGroup.add(sensorLine);
      }

      this.scene.add(gantryGroup);
    });
  }

  // 6. 32 Golden Medallions Placed Along the Straight Highway Lanes
  private spawnHighwayCollectibles() {
    const coinGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.22, 16);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.95,
      roughness: 0.15,
      emissive: 0x78350f,
      emissiveIntensity: 0.45,
    });

    // Spaced down the highway along lane lines
    const lanes = [-5.5, 0, 5.5];
    for (let i = 0; i < 32; i++) {
      const z = 150 + i * 150;
      const x = lanes[i % lanes.length];
      const id = i + 1;
      const label = `Speedway Apex ${id} (${z}m)`;

      this.collectibles.push({
        id,
        x,
        y: 1.2,
        z,
        collected: false,
        label,
      });

      const group = new THREE.Group();
      group.position.set(x, 1.2, z);

      const coinMesh = new THREE.Mesh(coinGeo, coinMat);
      coinMesh.castShadow = true;
      group.add(coinMesh);

      this.scene.add(group);
      this.collectibleMeshes.push(group);
    }
  }

  // Animation Loop Update
  public update(totalElapsed: number, delta: number) {
    // Spin coins with gentle floating bob
    this.collectibleMeshes.forEach((mesh, idx) => {
      if (mesh.visible) {
        mesh.rotation.y += delta * 2.5;
        mesh.position.y = 1.2 + Math.sin(totalElapsed * 3 + idx * 0.4) * 0.25;
      }
    });

    // Fade speed trap xenon flashes
    this.speedTrapFlashMeshes.forEach((item) => {
      const mat = item.mesh.material as THREE.MeshBasicMaterial;
      if (mat.opacity > 0) {
        mat.opacity = Math.max(0, mat.opacity - delta * 4.0);
      }
      if (item.light && item.light.intensity > 0) {
        item.light.intensity = Math.max(0, item.light.intensity - delta * 14.0);
      }
    });

    if (this.speedTrapFlashMesh) {
      const mat = this.speedTrapFlashMesh.material as THREE.MeshBasicMaterial;
      if (mat.opacity > 0) {
        mat.opacity = Math.max(0, mat.opacity - delta * 4.0);
      }
    }
  }

  public triggerSpeedTrapFlash(trapId?: string) {
    if (trapId && this.speedTrapFlashMeshes.has(trapId)) {
      const item = this.speedTrapFlashMeshes.get(trapId)!;
      (item.mesh.material as THREE.MeshBasicMaterial).opacity = 1.0;
      if (item.light) {
        item.light.intensity = 5.0;
      }
    } else if (this.speedTrapFlashMesh) {
      const mat = this.speedTrapFlashMesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 1.0;
    }
  }

  // Set Time of Day: Sunset, Night, Noon
  public setTimeOfDay(tod: TimeOfDay) {
    if (tod === 'sunset') {
      this.scene.background = new THREE.Color(0xfdba74);
      this.scene.fog = new THREE.FogExp2(0xfdba74, 0.0006);
      this.dirLight.color.setHex(0xf97316);
      this.dirLight.intensity = 2.2;
      this.ambientLight.color.setHex(0xffedd5);
      this.ambientLight.intensity = 0.55;
      this.streetLights.forEach((l) => (l.intensity = 1.0));
    } else if (tod === 'night') {
      this.scene.background = new THREE.Color(0x060814);
      this.scene.fog = new THREE.FogExp2(0x060814, 0.0008);
      this.dirLight.color.setHex(0x38bdf8);
      this.dirLight.intensity = 0.35;
      this.ambientLight.color.setHex(0x1e293b);
      this.ambientLight.intensity = 0.28;
      this.streetLights.forEach((l) => (l.intensity = 2.2));
    } else {
      // Noon
      this.scene.background = new THREE.Color(0xbae6fd);
      this.scene.fog = new THREE.FogExp2(0xbae6fd, 0.0004);
      this.dirLight.color.setHex(0xffffff);
      this.dirLight.intensity = 2.0;
      this.ambientLight.color.setHex(0xffffff);
      this.ambientLight.intensity = 0.7;
      this.streetLights.forEach((l) => (l.intensity = 0));
    }
  }
}
