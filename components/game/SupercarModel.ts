import * as THREE from 'three';
import { CarColorConfig, CaliperColorConfig } from '@/lib/game/types';

export const CAR_COLORS: CarColorConfig[] = [
  { name: 'Giallo Auge (Racing Yellow)', hex: '#FFC800', roughness: 0.16, metalness: 0.85, clearcoat: 1.0, label: 'Yellow' },
  { name: 'Arancio Borealis (Metallic Tangerine)', hex: '#FF5A00', roughness: 0.14, metalness: 0.9, clearcoat: 1.0, label: 'Orange' },
  { name: 'Verde Mantis (Toxic Pearl Lime)', hex: '#22C55E', roughness: 0.15, metalness: 0.8, clearcoat: 1.0, label: 'Lime' },
  { name: 'Rosso Mars (Passione Red)', hex: '#E11D48', roughness: 0.15, metalness: 0.88, clearcoat: 1.0, label: 'Red' },
  { name: 'Blu Cepheus (Riviera Cerulean)', hex: '#0284C7', roughness: 0.14, metalness: 0.88, clearcoat: 1.0, label: 'Blue' },
  { name: 'Nero Nemesis (Stealth Satin Black)', hex: '#111317', roughness: 0.32, metalness: 0.65, clearcoat: 0.4, label: 'Black' },
  { name: 'Bianco Monocerus (Pearl Ceramic)', hex: '#F8FAFC', roughness: 0.18, metalness: 0.75, clearcoat: 1.0, label: 'White' },
  { name: 'Viola Pasifae (Royal Amethyst)', hex: '#7C3AED', roughness: 0.16, metalness: 0.9, clearcoat: 1.0, label: 'Purple' },
  { name: 'Oro Elios (Champagne Liquid Gold)', hex: '#EAB308', roughness: 0.15, metalness: 0.92, clearcoat: 1.0, label: 'Gold' },
  { name: 'Argento Centenario (Titanium Silver)', hex: '#94A3B8', roughness: 0.14, metalness: 0.92, clearcoat: 1.0, label: 'Silver' },
];

export const CALIPER_COLORS: CaliperColorConfig[] = [
  { name: 'Brembo Racing Yellow', hex: '#FACC15', label: 'Yellow' },
  { name: 'Giallo Orange', hex: '#EA580C', label: 'Orange' },
  { name: 'Rosso Corsa Red', hex: '#EF4444', label: 'Red' },
  { name: 'Acid Green', hex: '#84CC16', label: 'Green' },
  { name: 'Electric Cyan', hex: '#06B6D4', label: 'Cyan' },
  { name: 'Bespoke Liquid Gold', hex: '#EAB308', label: 'Gold' },
  { name: 'Carbon Black', hex: '#18181B', label: 'Black' },
];

export class SupercarModel {
  public root: THREE.Group;
  public bodyGroup: THREE.Group;

  // Wheel assemblies
  public frontLeftWheel: THREE.Group;
  public frontRightWheel: THREE.Group;
  public rearLeftWheel: THREE.Group;
  public rearRightWheel: THREE.Group;

  public frontLeftSteer: THREE.Group;
  public frontRightSteer: THREE.Group;

  // Materials
  private bodyMaterial: THREE.MeshPhysicalMaterial;
  private carbonMaterial: THREE.MeshStandardMaterial;
  private glassMaterial: THREE.MeshPhysicalMaterial;
  private brakeCaliperMaterial: THREE.MeshStandardMaterial;
  private tailLightMaterial: THREE.MeshStandardMaterial;
  private headlightMaterial: THREE.MeshStandardMaterial;
  public exhaustGlowMaterial: THREE.MeshBasicMaterial;

  // Lights & Underglow
  public leftHeadlightSpot: THREE.SpotLight;
  public rightHeadlightSpot: THREE.SpotLight;
  public leftHeadlightTarget: THREE.Object3D;
  public rightHeadlightTarget: THREE.Object3D;
  public luxuryUnderglow: THREE.PointLight;

  // Exhaust Flame Visuals & World Positions
  public leftExhaustFlame: THREE.Mesh;
  public rightExhaustFlame: THREE.Mesh;
  public leftExhaustTip: THREE.Object3D;
  public rightExhaustTip: THREE.Object3D;

  constructor() {
    this.root = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);

    // Initial Materials
    this.bodyMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(CAR_COLORS[0].hex),
      metalness: CAR_COLORS[0].metalness,
      roughness: CAR_COLORS[0].roughness,
      clearcoat: CAR_COLORS[0].clearcoat,
      clearcoatRoughness: 0.1,
    });

    this.carbonMaterial = new THREE.MeshStandardMaterial({
      color: 0x181a1f,
      roughness: 0.45,
      metalness: 0.6,
    });

    this.glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x111625,
      transparent: true,
      opacity: 0.7,
      roughness: 0.05,
      metalness: 0.1,
      transmission: 0.6,
    });

    this.brakeCaliperMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(CALIPER_COLORS[0].hex),
      roughness: 0.25,
      metalness: 0.8,
    });

    this.tailLightMaterial = new THREE.MeshStandardMaterial({
      color: 0x330000,
      emissive: 0xff0022,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });

    this.headlightMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xddf0ff,
      emissiveIntensity: 2.5,
      roughness: 0.1,
    });

    this.exhaustGlowMaterial = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
    });

    // Anchors for dynamic particle emission in world space
    this.leftExhaustTip = new THREE.Object3D();
    this.leftExhaustTip.position.set(-0.18, 0.55, -2.42);
    this.bodyGroup.add(this.leftExhaustTip);

    this.rightExhaustTip = new THREE.Object3D();
    this.rightExhaustTip.position.set(0.18, 0.55, -2.42);
    this.bodyGroup.add(this.rightExhaustTip);

    // Build the Exotic Supercar Body
    this.buildChassisAndCabin();
    this.buildAerodynamics();
    this.buildLights();
    this.buildEngineBay();
    this.buildExhausts();
    this.buildLuxuryCockpit();

    // Wheel setup
    const wheelY = 0.35;
    const wheelX = 0.96;
    const frontZ = 1.38;
    const rearZ = -1.35;

    // Front Steerable Knuckles
    this.frontLeftSteer = new THREE.Group();
    this.frontLeftSteer.position.set(-wheelX, wheelY, frontZ);
    this.frontLeftWheel = this.createWheelMesh('left');
    this.frontLeftSteer.add(this.frontLeftWheel);
    this.root.add(this.frontLeftSteer);

    this.frontRightSteer = new THREE.Group();
    this.frontRightSteer.position.set(wheelX, wheelY, frontZ);
    this.frontRightWheel = this.createWheelMesh('right');
    this.frontRightSteer.add(this.frontRightWheel);
    this.root.add(this.frontRightSteer);

    // Rear Wheels (Direct mount)
    this.rearLeftWheel = this.createWheelMesh('left');
    this.rearLeftWheel.position.set(-wheelX - 0.04, wheelY + 0.02, rearZ);
    this.root.add(this.rearLeftWheel);

    this.rearRightWheel = this.createWheelMesh('right');
    this.rearRightWheel.position.set(wheelX + 0.04, wheelY + 0.02, rearZ);
    this.root.add(this.rearRightWheel);

    // Headlight Spotlights
    this.leftHeadlightTarget = new THREE.Object3D();
    this.leftHeadlightTarget.position.set(-0.6, 0.2, 12);
    this.root.add(this.leftHeadlightTarget);

    this.leftHeadlightSpot = new THREE.SpotLight(0xf0f7ff, 8, 38, Math.PI / 6, 0.45, 1.2);
    this.leftHeadlightSpot.position.set(-0.6, 0.55, 2.1);
    this.leftHeadlightSpot.target = this.leftHeadlightTarget;
    this.root.add(this.leftHeadlightSpot);

    this.rightHeadlightTarget = new THREE.Object3D();
    this.rightHeadlightTarget.position.set(0.6, 0.2, 12);
    this.root.add(this.rightHeadlightTarget);

    this.rightHeadlightSpot = new THREE.SpotLight(0xf0f7ff, 8, 38, Math.PI / 6, 0.45, 1.2);
    this.rightHeadlightSpot.position.set(0.6, 0.55, 2.1);
    this.rightHeadlightSpot.target = this.rightHeadlightTarget;
    this.root.add(this.rightHeadlightSpot);

    // Luxury Chassis Neon Underglow
    this.luxuryUnderglow = new THREE.PointLight(0x06b6d4, 2.2, 5.0, 1.8);
    this.luxuryUnderglow.position.set(0, 0.15, 0);
    this.bodyGroup.add(this.luxuryUnderglow);

    // Flame meshes
    const flameGeo = new THREE.ConeGeometry(0.1, 0.45, 8);
    flameGeo.rotateX(-Math.PI / 2);
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
    });
    this.leftExhaustFlame = new THREE.Mesh(flameGeo, flameMat);
    this.leftExhaustFlame.position.set(-0.24, 0.55, -2.55);
    this.bodyGroup.add(this.leftExhaustFlame);

    this.rightExhaustFlame = new THREE.Mesh(flameGeo, flameMat.clone());
    this.rightExhaustFlame.position.set(0.24, 0.55, -2.55);
    this.bodyGroup.add(this.rightExhaustFlame);

    // Cast & Receive Shadows
    this.root.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });
  }

  // Sculpt the low-slung, faceted Lamborghini wedge body
  private buildChassisAndCabin() {
    // Lower main floorpan / undertray
    const undertrayGeo = new THREE.BoxGeometry(1.84, 0.16, 4.4);
    const undertray = new THREE.Mesh(undertrayGeo, this.carbonMaterial);
    undertray.position.set(0, 0.22, 0);
    this.bodyGroup.add(undertray);

    // Main wedge body mid-section
    const midBodyGeo = new THREE.BoxGeometry(1.88, 0.38, 2.2);
    const midBody = new THREE.Mesh(midBodyGeo, this.bodyMaterial);
    midBody.position.set(0, 0.42, 0);
    this.bodyGroup.add(midBody);

    // Sloped Front Hood / Frunk (Aggressive downward rake)
    const hoodGeo = new THREE.BufferGeometry();
    // Custom wedge vertices for razor front
    const hoodVertices = new Float32Array([
      // Front nose tip
      -0.78, 0.32, 2.35,   0.78, 0.32, 2.35,   0.88, 0.52, 1.1,
      -0.78, 0.32, 2.35,   0.88, 0.52, 1.1,  -0.88, 0.52, 1.1,
      // Left fender chamfer
      -0.88, 0.52, 1.1,  -0.78, 0.32, 2.35,  -0.96, 0.34, 1.8,
      -0.96, 0.34, 1.8,  -0.96, 0.52, 1.1,   -0.88, 0.52, 1.1,
      // Right fender chamfer
      0.78, 0.32, 2.35,   0.88, 0.52, 1.1,    0.96, 0.34, 1.8,
      0.96, 0.34, 1.8,    0.88, 0.52, 1.1,    0.96, 0.52, 1.1,
    ]);
    hoodGeo.setAttribute('position', new THREE.BufferAttribute(hoodVertices, 3));
    hoodGeo.computeVertexNormals();
    const hood = new THREE.Mesh(hoodGeo, this.bodyMaterial);
    this.bodyGroup.add(hood);

    // Front Nose Center V-cut
    const noseGeo = new THREE.CylinderGeometry(0.12, 0.8, 0.7, 4);
    noseGeo.rotateX(Math.PI / 3);
    const nose = new THREE.Mesh(noseGeo, this.bodyMaterial);
    nose.position.set(0, 0.36, 2.1);
    nose.scale.set(1.4, 0.5, 0.9);
    this.bodyGroup.add(nose);

    // Recessed hood extractors / air vents (Carbon fiber dual slots)
    const ventLGeo = new THREE.BoxGeometry(0.24, 0.05, 0.5);
    ventLGeo.rotateY(0.15);
    const ventL = new THREE.Mesh(ventLGeo, this.carbonMaterial);
    ventL.position.set(-0.35, 0.49, 1.45);
    this.bodyGroup.add(ventL);

    const ventR = ventL.clone();
    ventR.rotation.y = -0.15;
    ventR.position.set(0.35, 0.49, 1.45);
    this.bodyGroup.add(ventR);

    // Cockpit / Greenhouse Canopy (Low roofline, sloped raked windshield)
    const cabinGeo = new THREE.BufferGeometry();
    const cabinVertices = new Float32Array([
      // Windshield
      -0.75, 0.52, 0.95,   0.75, 0.52, 0.95,   0.58, 0.88, 0.05,
      -0.75, 0.52, 0.95,   0.58, 0.88, 0.05,  -0.58, 0.88, 0.05,
      // Roof
      -0.58, 0.88, 0.05,   0.58, 0.88, 0.05,   0.55, 0.86, -0.75,
      -0.58, 0.88, 0.05,   0.55, 0.86, -0.75, -0.55, 0.86, -0.75,
      // Rear glass slope (Engine cover window)
      -0.55, 0.86, -0.75,  0.55, 0.86, -0.75,  0.68, 0.58, -1.65,
      -0.55, 0.86, -0.75,  0.68, 0.58, -1.65, -0.68, 0.58, -1.65,
      // Left window
      -0.75, 0.52, 0.95,  -0.58, 0.88, 0.05,  -0.55, 0.86, -0.75,
      -0.75, 0.52, 0.95,  -0.55, 0.86, -0.75, -0.84, 0.52, -0.75,
      // Right window
      0.75, 0.52, 0.95,   0.55, 0.86, -0.75,   0.58, 0.88, 0.05,
      0.75, 0.52, 0.95,   0.84, 0.52, -0.75,   0.55, 0.86, -0.75,
    ]);
    cabinGeo.setAttribute('position', new THREE.BufferAttribute(cabinVertices, 3));
    cabinGeo.computeVertexNormals();
    const cabin = new THREE.Mesh(cabinGeo, this.glassMaterial);
    this.bodyGroup.add(cabin);

    // Roof Center Air Scoop (Periscope intake)
    const roofScoopGeo = new THREE.BoxGeometry(0.32, 0.08, 0.7);
    const roofScoop = new THREE.Mesh(roofScoopGeo, this.carbonMaterial);
    roofScoop.position.set(0, 0.91, -0.32);
    this.bodyGroup.add(roofScoop);

    // Scissor Door Body Side Sculpt & NACA Air Intakes
    const sideIntakeGeo = new THREE.BoxGeometry(0.18, 0.35, 0.85);
    const sideIntakeL = new THREE.Mesh(sideIntakeGeo, this.carbonMaterial);
    sideIntakeL.position.set(-0.95, 0.44, -0.45);
    sideIntakeL.rotation.y = 0.08;
    this.bodyGroup.add(sideIntakeL);

    const sideIntakeR = sideIntakeL.clone();
    sideIntakeR.position.x = 0.95;
    sideIntakeR.rotation.y = -0.08;
    this.bodyGroup.add(sideIntakeR);

    // Distinctive Lambo Side Flares (Rear Muscular Haunches)
    const haunchGeo = new THREE.BoxGeometry(0.24, 0.38, 1.4);
    const haunchL = new THREE.Mesh(haunchGeo, this.bodyMaterial);
    haunchL.position.set(-0.96, 0.48, -1.25);
    haunchL.rotation.z = -0.1;
    this.bodyGroup.add(haunchL);

    const haunchR = haunchL.clone();
    haunchR.position.x = 0.96;
    haunchR.rotation.z = 0.1;
    this.bodyGroup.add(haunchR);

    // Aerodynamic Carbon Side Mirrors with Crystal LED Indicators
    const mirrorStemGeo = new THREE.BoxGeometry(0.14, 0.03, 0.04);
    const mirrorHousingGeo = new THREE.BoxGeometry(0.2, 0.08, 0.12);
    mirrorHousingGeo.rotateY(0.2);

    const mirrorStemL = new THREE.Mesh(mirrorStemGeo, this.carbonMaterial);
    mirrorStemL.position.set(-0.84, 0.62, 0.62);
    this.bodyGroup.add(mirrorStemL);

    const mirrorL = new THREE.Mesh(mirrorHousingGeo, this.bodyMaterial);
    mirrorL.position.set(-0.94, 0.63, 0.62);
    this.bodyGroup.add(mirrorL);

    const mirrorStemR = mirrorStemL.clone();
    mirrorStemR.position.x = 0.84;
    this.bodyGroup.add(mirrorStemR);

    const mirrorR = mirrorL.clone();
    mirrorR.position.x = 0.94;
    mirrorR.rotation.y = -0.2;
    this.bodyGroup.add(mirrorR);

    // Front Nose Crystal Apex Supercar Badge (Illuminated jewel emblem)
    const badgeGeo = new THREE.BoxGeometry(0.08, 0.02, 0.09);
    const badgeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const badge = new THREE.Mesh(badgeGeo, badgeMat);
    badge.position.set(0, 0.41, 2.22);
    badge.rotation.x = -0.3;
    this.bodyGroup.add(badge);

    // Roof Aerodynamic Shark Fin Stabilizer
    const sharkFinGeo = new THREE.BoxGeometry(0.025, 0.12, 0.4);
    const sharkFin = new THREE.Mesh(sharkFinGeo, this.carbonMaterial);
    sharkFin.position.set(0, 0.94, -0.6);
    this.bodyGroup.add(sharkFin);

    // Handcrafted Italian Alcantara Bucket Seats with Contrast Racing Harness
    const seatGeo = new THREE.BoxGeometry(0.38, 0.45, 0.35);
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xe11d48 });

    const seatL = new THREE.Mesh(seatGeo, seatMat);
    seatL.position.set(-0.35, 0.58, -0.15);
    this.bodyGroup.add(seatL);

    // Racing center stripe on driver seat
    const seatStripeGeo = new THREE.BoxGeometry(0.06, 0.46, 0.36);
    const seatStripeL = new THREE.Mesh(seatStripeGeo, stripeMat);
    seatStripeL.position.set(-0.35, 0.58, -0.15);
    this.bodyGroup.add(seatStripeL);

    const seatR = seatL.clone();
    seatR.position.x = 0.35;
    this.bodyGroup.add(seatR);

    const seatStripeR = seatStripeL.clone();
    seatStripeR.position.x = 0.35;
    this.bodyGroup.add(seatStripeR);

    // Headrests with embossed styling
    const headrestGeo = new THREE.BoxGeometry(0.22, 0.16, 0.14);
    const headrestL = new THREE.Mesh(headrestGeo, seatMat);
    headrestL.position.set(-0.35, 0.84, -0.22);
    this.bodyGroup.add(headrestL);

    const headrestR = headrestL.clone();
    headrestR.position.x = 0.35;
    this.bodyGroup.add(headrestR);

    // Interior Steering Wheel
    const wheelRimGeo = new THREE.TorusGeometry(0.12, 0.02, 8, 16);
    const wheelRim = new THREE.Mesh(wheelRimGeo, this.carbonMaterial);
    wheelRim.position.set(-0.35, 0.65, 0.35);
    wheelRim.rotation.x = 0.35;
    this.bodyGroup.add(wheelRim);
  }

  // Carbon Fiber Splitters, Side Skirts, Rear Diffuser and Active Aerodynamic Spoiler
  private buildAerodynamics() {
    // Front Splitter (Ground effect low lip with winglets)
    const frontSplitterGeo = new THREE.BoxGeometry(1.88, 0.05, 0.65);
    const frontSplitter = new THREE.Mesh(frontSplitterGeo, this.carbonMaterial);
    frontSplitter.position.set(0, 0.16, 2.15);
    this.bodyGroup.add(frontSplitter);

    // Front Aerodynamic Keel (Center splitter support)
    const keelGeo = new THREE.BoxGeometry(0.12, 0.1, 0.4);
    const keel = new THREE.Mesh(keelGeo, this.carbonMaterial);
    keel.position.set(0, 0.18, 2.22);
    this.bodyGroup.add(keel);

    // Front Winglets (Vertical aerodynamic endplates)
    const wingletGeo = new THREE.BoxGeometry(0.04, 0.18, 0.28);
    const wingletL = new THREE.Mesh(wingletGeo, this.carbonMaterial);
    wingletL.position.set(-0.94, 0.22, 2.25);
    this.bodyGroup.add(wingletL);

    const wingletR = wingletL.clone();
    wingletR.position.x = 0.94;
    this.bodyGroup.add(wingletR);

    // Front Canards / Dive Planes (Hypercar vortex generators)
    for (let c = 0; c < 2; c++) {
      const canardGeo = new THREE.BoxGeometry(0.24, 0.02, 0.16);
      canardGeo.rotateZ(c === 0 ? 0.25 : 0.35);
      canardGeo.rotateY(0.2);
      const canardL = new THREE.Mesh(canardGeo, this.carbonMaterial);
      canardL.position.set(-0.84 - c * 0.04, 0.32 + c * 0.12, 2.05 - c * 0.12);
      this.bodyGroup.add(canardL);

      const canardRGeo = new THREE.BoxGeometry(0.24, 0.02, 0.16);
      canardRGeo.rotateZ(c === 0 ? -0.25 : -0.35);
      canardRGeo.rotateY(-0.2);
      const canardR = new THREE.Mesh(canardRGeo, this.carbonMaterial);
      canardR.position.set(0.84 + c * 0.04, 0.32 + c * 0.12, 2.05 - c * 0.12);
      this.bodyGroup.add(canardR);
    }

    // Carbon Side Skirts (Along doors with aero winglets)
    const skirtGeo = new THREE.BoxGeometry(0.12, 0.06, 2.2);
    const skirtL = new THREE.Mesh(skirtGeo, this.carbonMaterial);
    skirtL.position.set(-0.98, 0.16, 0.05);
    this.bodyGroup.add(skirtL);

    const skirtR = skirtL.clone();
    skirtR.position.x = 0.98;
    this.bodyGroup.add(skirtR);

    // Side skirt rear vertical fins
    const sideFinGeo = new THREE.BoxGeometry(0.04, 0.18, 0.22);
    const sideFinL = new THREE.Mesh(sideFinGeo, this.carbonMaterial);
    sideFinL.position.set(-1.01, 0.22, -0.92);
    this.bodyGroup.add(sideFinL);

    const sideFinR = sideFinL.clone();
    sideFinR.position.x = 1.01;
    this.bodyGroup.add(sideFinR);

    // Aggressive Rear Diffuser with 6 vertical airflow fins
    const diffuserGeo = new THREE.BoxGeometry(1.84, 0.12, 0.75);
    diffuserGeo.rotateX(0.15);
    const diffuser = new THREE.Mesh(diffuserGeo, this.carbonMaterial);
    diffuser.position.set(0, 0.22, -2.18);
    this.bodyGroup.add(diffuser);

    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const finGeo = new THREE.BoxGeometry(0.025, 0.18, 0.6);
      const fin = new THREE.Mesh(finGeo, this.carbonMaterial);
      fin.position.set(i * 0.22, 0.22, -2.18);
      this.bodyGroup.add(fin);
    }

    // Central F1 Rain / Flashing Brake Strobe Light
    const f1LightGeo = new THREE.BoxGeometry(0.14, 0.08, 0.04);
    const f1LightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const f1Light = new THREE.Mesh(f1LightGeo, f1LightMat);
    f1Light.position.set(0, 0.24, -2.32);
    this.bodyGroup.add(f1Light);

    // High-performance GT Rear Wing / Spoiler (Swan neck uprights & Gurney Flap)
    const wingBladeGeo = new THREE.BoxGeometry(1.98, 0.04, 0.44);
    const wingBlade = new THREE.Mesh(wingBladeGeo, this.carbonMaterial);
    wingBlade.position.set(0, 0.96, -2.15);
    wingBlade.rotation.x = -0.06;
    this.bodyGroup.add(wingBlade);

    // Gurney flap (Rear trailing edge aero lip)
    const gurneyGeo = new THREE.BoxGeometry(1.92, 0.03, 0.02);
    const gurney = new THREE.Mesh(gurneyGeo, this.carbonMaterial);
    gurney.position.set(0, 0.99, -2.36);
    this.bodyGroup.add(gurney);

    // Wing upright pylons (Swan neck mounts)
    const pylonGeo = new THREE.BoxGeometry(0.04, 0.36, 0.2);
    const pylonL = new THREE.Mesh(pylonGeo, this.carbonMaterial);
    pylonL.position.set(-0.48, 0.79, -2.05);
    this.bodyGroup.add(pylonL);

    const pylonR = pylonL.clone();
    pylonR.position.x = 0.48;
    this.bodyGroup.add(pylonR);

    // Wing endplates (Faceted carbon endplates with aerodynamic slots)
    const endplateGeo = new THREE.BoxGeometry(0.03, 0.22, 0.52);
    const endplateL = new THREE.Mesh(endplateGeo, this.carbonMaterial);
    endplateL.position.set(-0.99, 0.96, -2.15);
    this.bodyGroup.add(endplateL);

    const endplateR = endplateL.clone();
    endplateR.position.x = 0.99;
    this.bodyGroup.add(endplateR);
  }

  // Iconic Lamborghini Y-Shaped Headlights & Hexagonal Tail Light Strips
  private buildLights() {
    // Left Y-Headlight: 3 glowing LED bars meeting in a fork
    const yBar1Geo = new THREE.BoxGeometry(0.24, 0.035, 0.05);
    const yBar1L = new THREE.Mesh(yBar1Geo, this.headlightMaterial);
    yBar1L.position.set(-0.62, 0.45, 2.14);
    yBar1L.rotation.y = 0.25;
    yBar1L.rotation.z = 0.2;
    this.bodyGroup.add(yBar1L);

    const yBar2Geo = new THREE.BoxGeometry(0.2, 0.035, 0.05);
    const yBar2L = new THREE.Mesh(yBar2Geo, this.headlightMaterial);
    yBar2L.position.set(-0.72, 0.48, 2.05);
    yBar2L.rotation.y = 0.3;
    yBar2L.rotation.z = -0.4;
    this.bodyGroup.add(yBar2L);

    // Right Y-Headlight
    const yBar1R = yBar1L.clone();
    yBar1R.position.x = 0.62;
    yBar1R.rotation.y = -0.25;
    yBar1R.rotation.z = -0.2;
    this.bodyGroup.add(yBar1R);

    const yBar2R = yBar2L.clone();
    yBar2R.position.x = 0.72;
    yBar2R.rotation.y = -0.3;
    yBar2R.rotation.z = 0.4;
    this.bodyGroup.add(yBar2R);

    // Rear Taillights: Wide angular LED lightbar across the rear fascia
    const tailBarGeo = new THREE.BoxGeometry(1.68, 0.055, 0.06);
    const tailBar = new THREE.Mesh(tailBarGeo, this.tailLightMaterial);
    tailBar.position.set(0, 0.62, -2.26);
    this.bodyGroup.add(tailBar);

    // Distinctive Lambo Y-shape rear accents
    const rearYGeo = new THREE.BoxGeometry(0.26, 0.045, 0.04);
    const rearYL = new THREE.Mesh(rearYGeo, this.tailLightMaterial);
    rearYL.position.set(-0.65, 0.62, -2.26);
    rearYL.rotation.z = 0.25;
    this.bodyGroup.add(rearYL);

    const rearYR = rearYL.clone();
    rearYR.position.x = 0.65;
    rearYR.rotation.z = -0.25;
    this.bodyGroup.add(rearYR);
  }

  // Mid-Engine Bay with V12 intake manifolds visible under rear louvers
  private buildEngineBay() {
    const engineBlockGeo = new THREE.BoxGeometry(0.68, 0.24, 0.85);
    const engineMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9, roughness: 0.3 });
    const engineBlock = new THREE.Mesh(engineBlockGeo, engineMat);
    engineBlock.position.set(0, 0.52, -1.18);
    this.bodyGroup.add(engineBlock);

    // V12 Red Intake Plenums (Two gold/red banks)
    const plenumGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.72, 10);
    plenumGeo.rotateX(Math.PI / 2);
    const plenumMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.2 });

    const plenumL = new THREE.Mesh(plenumGeo, plenumMat);
    plenumL.position.set(-0.18, 0.66, -1.18);
    this.bodyGroup.add(plenumL);

    const plenumR = plenumL.clone();
    plenumR.position.x = 0.18;
    this.bodyGroup.add(plenumR);

    // Twin High-Boost Turbochargers (Polished chrome turbine snail housings)
    const turboGeo = new THREE.TorusGeometry(0.09, 0.04, 8, 16);
    const turboMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.1 });

    const turboL = new THREE.Mesh(turboGeo, turboMat);
    turboL.position.set(-0.32, 0.48, -1.45);
    turboL.rotation.y = Math.PI / 2;
    this.bodyGroup.add(turboL);

    const turboR = turboL.clone();
    turboR.position.x = 0.32;
    this.bodyGroup.add(turboR);

    // Structural Carbon Fiber X-Brace (Rigidity strut bar across mid-engine bay)
    const braceMat = this.carbonMaterial;
    const barGeo1 = new THREE.CylinderGeometry(0.018, 0.018, 0.98, 8);
    barGeo1.rotateZ(0.65);
    barGeo1.rotateX(0.15);
    const bar1 = new THREE.Mesh(barGeo1, braceMat);
    bar1.position.set(0, 0.74, -1.18);
    this.bodyGroup.add(bar1);

    const barGeo2 = new THREE.CylinderGeometry(0.018, 0.018, 0.98, 8);
    barGeo2.rotateZ(-0.65);
    barGeo2.rotateX(0.15);
    const bar2 = new THREE.Mesh(barGeo2, braceMat);
    bar2.position.set(0, 0.74, -1.18);
    this.bodyGroup.add(bar2);

    // Louvered Rear Engine Glass Cover Blades (Hexagonal louvers)
    for (let i = 0; i < 4; i++) {
      const louverGeo = new THREE.BoxGeometry(0.85 - i * 0.05, 0.02, 0.12);
      louverGeo.rotateX(0.22);
      const louver = new THREE.Mesh(louverGeo, this.carbonMaterial);
      louver.position.set(0, 0.82 - i * 0.065, -0.95 - i * 0.22);
      this.bodyGroup.add(louver);
    }
  }

  // High-mounted Central Quad Hexagonal Titanium Exhausts with Heat-Blued Gradient Lips
  private buildExhausts() {
    const pipeOuterGeo = new THREE.CylinderGeometry(0.075, 0.08, 0.22, 12);
    pipeOuterGeo.rotateX(Math.PI / 2);

    const pipeInnerGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.23, 12);
    pipeInnerGeo.rotateX(Math.PI / 2);

    // Heat-treated titanium material with rainbow blue-gold sheen
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.95,
      roughness: 0.2,
    });

    const heatBlueMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      metalness: 0.9,
      roughness: 0.15,
    });

    // 4 High-mounted central exhaust tips: -0.22, -0.075, 0.075, 0.22
    const positionsX = [-0.22, -0.075, 0.075, 0.22];

    positionsX.forEach((xPos, idx) => {
      const pipe = new THREE.Mesh(pipeOuterGeo, titaniumMat);
      pipe.position.set(xPos, 0.55, -2.34);
      this.bodyGroup.add(pipe);

      // Heat-blued titanium lip ring
      const lipRingGeo = new THREE.TorusGeometry(0.076, 0.008, 8, 16);
      const lipRing = new THREE.Mesh(lipRingGeo, heatBlueMat);
      lipRing.position.set(xPos, 0.55, -2.44);
      this.bodyGroup.add(lipRing);

      // Internal glowing flame chamber mesh
      const innerChamber = new THREE.Mesh(pipeInnerGeo, this.exhaustGlowMaterial);
      innerChamber.position.set(xPos, 0.55, -2.35);
      this.bodyGroup.add(innerChamber);
    });
  }

  // Highly Detailed Italian Luxury Cockpit Visible Through Glass
  private buildLuxuryCockpit() {
    // Alcantara / Leather Dashboard
    const dashGeo = new THREE.BoxGeometry(1.4, 0.16, 0.45);
    const dashMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85, metalness: 0.1 });
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.position.set(0, 0.62, 0.45);
    this.bodyGroup.add(dash);

    // Digital Driver Display (Glowing TFT Instrument Cluster)
    const clusterGeo = new THREE.BoxGeometry(0.3, 0.1, 0.02);
    const clusterMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const cluster = new THREE.Mesh(clusterGeo, clusterMat);
    cluster.position.set(-0.35, 0.68, 0.42);
    cluster.rotation.x = -0.25;
    this.bodyGroup.add(cluster);

    // Center Console & Transmission Tunnel (Carbon Fiber)
    const consoleGeo = new THREE.BoxGeometry(0.24, 0.2, 0.85);
    const console = new THREE.Mesh(consoleGeo, this.carbonMaterial);
    console.position.set(0, 0.46, 0.05);
    this.bodyGroup.add(console);

    // Red Missile Flip-Cover Ignition Switch
    const switchGeo = new THREE.BoxGeometry(0.05, 0.04, 0.07);
    const switchMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.6, roughness: 0.3 });
    const startSwitch = new THREE.Mesh(switchGeo, switchMat);
    startSwitch.position.set(0, 0.58, 0.12);
    this.bodyGroup.add(startSwitch);

    // F1 Carbon Fiber Paddle Shifters behind steering wheel
    const paddleGeo = new THREE.BoxGeometry(0.015, 0.12, 0.035);
    const paddleL = new THREE.Mesh(paddleGeo, this.carbonMaterial);
    paddleL.position.set(-0.42, 0.65, 0.3);
    this.bodyGroup.add(paddleL);

    const paddleR = paddleL.clone();
    paddleR.position.x = -0.28;
    this.bodyGroup.add(paddleR);

    // Red 12 o'clock center stripe on steering wheel
    const stripeGeo = new THREE.BoxGeometry(0.02, 0.04, 0.02);
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.set(-0.35, 0.77, 0.35);
    this.bodyGroup.add(stripe);
  }

  // High-Fidelity Supercar Wheel with Low Profile Tire, Y-Spoke Rim & Brembo Caliper
  private createWheelMesh(side: 'left' | 'right'): THREE.Group {
    const wheelGroup = new THREE.Group();

    // Tire (Rubber with low profile sidewall and white tire lettering)
    const tireGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.3, 24);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x141416,
      roughness: 0.88,
      metalness: 0.1,
    });
    const tire = new THREE.Mesh(tireGeo, tireMat);
    wheelGroup.add(tire);

    // White High-Performance Tire Sidewall Lettering / Accent Decals
    const letterGeo = new THREE.TorusGeometry(0.32, 0.006, 6, 24, Math.PI / 3);
    letterGeo.rotateY(Math.PI / 2);
    const letterMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

    const letter1 = new THREE.Mesh(letterGeo, letterMat);
    letter1.position.set(side === 'left' ? -0.151 : 0.151, 0, 0);
    letter1.rotation.x = 0;
    wheelGroup.add(letter1);

    const letter2 = new THREE.Mesh(letterGeo, letterMat);
    letter2.position.set(side === 'left' ? -0.151 : 0.151, 0, 0);
    letter2.rotation.x = Math.PI;
    wheelGroup.add(letter2);

    // Wheel Rim Outer Lip (Gloss Gunmetal Diamond-Cut Anthracite)
    const rimLipGeo = new THREE.TorusGeometry(0.27, 0.02, 12, 24);
    rimLipGeo.rotateY(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x1f242d,
      metalness: 0.95,
      roughness: 0.18,
    });
    const rimLip = new THREE.Mesh(rimLipGeo, rimMat);
    rimLip.position.set(side === 'left' ? -0.13 : 0.13, 0, 0);
    wheelGroup.add(rimLip);

    // 10-Spoke Directional Turbine Lightweight Forged Hypercar Rim
    const spokeGroup = new THREE.Group();
    spokeGroup.position.set(side === 'left' ? -0.12 : 0.12, 0, 0);

    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI * 2) / 10;
      const spokeGeo = new THREE.BoxGeometry(0.028, 0.25, 0.028);
      const spoke = new THREE.Mesh(spokeGeo, rimMat);
      spoke.position.set(0, (Math.sin(angle) * 0.14), (Math.cos(angle) * 0.14));
      spoke.rotation.x = angle;
      // Slight directional turbine aero blade pitch
      spoke.rotation.y = (side === 'left' ? 0.2 : -0.2);
      spokeGroup.add(spoke);
    }

    // Center Forged Centerlock Hub with Gold Anodized Cap
    const hubGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.045, 16);
    hubGeo.rotateZ(Math.PI / 2);
    const hubMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.9, roughness: 0.2 });
    const hub = new THREE.Mesh(hubGeo, hubMat);
    spokeGroup.add(hub);

    wheelGroup.add(spokeGroup);

    // Carbon-Ceramic Cross-Drilled Ventilated Brake Rotor Disc
    const discGeo = new THREE.CylinderGeometry(0.245, 0.245, 0.022, 24);
    discGeo.rotateZ(Math.PI / 2);
    const discMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.92,
      roughness: 0.35,
    });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.set(side === 'left' ? -0.06 : 0.06, 0, 0);
    wheelGroup.add(disc);

    // Rotor Center Hat (Lightweight Billet Aluminum Bell)
    const hatGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.026, 16);
    hatGeo.rotateZ(Math.PI / 2);
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9, roughness: 0.2 });
    const hat = new THREE.Mesh(hatGeo, hatMat);
    hat.position.set(side === 'left' ? -0.065 : 0.065, 0, 0);
    wheelGroup.add(hat);

    // Colored Brembo-Style Big Brake Caliper (Top-mounted)
    const caliperGeo = new THREE.BoxGeometry(0.07, 0.14, 0.18);
    const caliper = new THREE.Mesh(caliperGeo, this.brakeCaliperMaterial);
    caliper.position.set(side === 'left' ? -0.06 : 0.06, 0.14, 0);
    wheelGroup.add(caliper);

    return wheelGroup;
  }

  // Update Visuals (Wheel Rotation, Steering Angle, Suspension Pitch & Roll, Lights, Nitro Flame, Downshift Exhaust Flame Glow)
  public update(
    speedMph: number,
    steeringAngle: number,
    isBraking: boolean,
    isNitro: boolean,
    headlightsOn: boolean,
    suspensionPitch: number,
    suspensionRoll: number,
    delta: number,
    isExhaustFlashing: boolean = false,
    exhaustFlameIntensity: number = 0
  ) {
    // Steer front wheels smoothly
    this.frontLeftSteer.rotation.y = steeringAngle;
    this.frontRightSteer.rotation.y = steeringAngle;

    // Spin wheels according to speed (v = omega * r)
    // Convert MPH to meters/second: 1 mph ≈ 0.447 m/s, tire radius ≈ 0.35m
    const wheelRotSpeed = (speedMph * 0.447) / 0.35;
    const wheelDelta = wheelRotSpeed * delta;

    this.frontLeftWheel.rotation.x += wheelDelta;
    this.frontRightWheel.rotation.x += wheelDelta;
    this.rearLeftWheel.rotation.x += wheelDelta;
    this.rearRightWheel.rotation.x += wheelDelta;

    // Body Roll & Pitch (Suspension compliance)
    this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, suspensionPitch, 0.15);
    this.bodyGroup.rotation.z = THREE.MathUtils.lerp(this.bodyGroup.rotation.z, suspensionRoll, 0.15);

    // Brake lights reaction
    if (isBraking) {
      this.tailLightMaterial.emissive.setHex(0xff1122);
      this.tailLightMaterial.emissiveIntensity = 3.5;
    } else {
      this.tailLightMaterial.emissive.setHex(0xaa0015);
      this.tailLightMaterial.emissiveIntensity = 1.0;
    }

    // Headlight spotlights
    this.leftHeadlightSpot.visible = headlightsOn;
    this.rightHeadlightSpot.visible = headlightsOn;
    this.headlightMaterial.emissiveIntensity = headlightsOn ? 3.0 : 0.8;

    // Internal exhaust tip chamber glow (Red-hot titanium on downshift / nitro)
    if (isExhaustFlashing || (isNitro && speedMph > 20)) {
      this.exhaustGlowMaterial.opacity = 0.95;
      this.exhaustGlowMaterial.color.setHex(isNitro ? 0x06b6d4 : 0x38bdf8);
    } else {
      this.exhaustGlowMaterial.opacity = THREE.MathUtils.lerp(this.exhaustGlowMaterial.opacity, 0, delta * 12);
    }

    // Exhaust Nitro & Downshift Cone Flames
    const flameMat = this.leftExhaustFlame.material as THREE.MeshBasicMaterial;
    if (isNitro && speedMph > 20) {
      flameMat.color.setHex(0x06b6d4);
      flameMat.opacity = 0.85 + Math.random() * 0.15;
      const flicker = 0.9 + Math.random() * 0.35;
      this.leftExhaustFlame.scale.set(flicker, flicker, flicker);
      this.rightExhaustFlame.scale.set(flicker, flicker, flicker);
    } else if (isExhaustFlashing) {
      // Downshift flame tongues
      flameMat.color.setHex(Math.random() > 0.4 ? 0x38bdf8 : 0xf97316);
      flameMat.opacity = 0.9 + Math.random() * 0.1;
      const flicker = (1.0 + Math.random() * 0.5) * (0.8 + exhaustFlameIntensity * 0.4);
      this.leftExhaustFlame.scale.set(flicker, flicker, flicker * 1.5);
      this.rightExhaustFlame.scale.set(flicker, flicker, flicker * 1.5);
    } else {
      flameMat.opacity = THREE.MathUtils.lerp(flameMat.opacity, 0, delta * 14);
      this.leftExhaustFlame.scale.set(0.1, 0.1, 0.1);
      this.rightExhaustFlame.scale.set(0.1, 0.1, 0.1);
    }
  }

  // Paint shop update
  public setPaintColor(colorHex: string, roughness = 0.18, metalness = 0.85, clearcoat = 1.0) {
    this.bodyMaterial.color.set(colorHex);
    this.bodyMaterial.roughness = roughness;
    this.bodyMaterial.metalness = metalness;
    this.bodyMaterial.clearcoat = clearcoat;
  }

  public setCaliperColor(colorHex: string) {
    this.brakeCaliperMaterial.color.set(colorHex);
  }
}
