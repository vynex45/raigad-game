import * as THREE from 'three';
import type { RaigadMaterials } from './textures';

export interface PlayerRig {
  root: THREE.Group;
  body: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  phetaTail: THREE.Mesh;
  shadowDisc: THREE.Mesh;
  updateAnimation: (params: {
    dt: number;
    elapsed: number;
    speed: number;
    isRunning: boolean;
    isCrouching: boolean;
    isClimbing?: boolean;
    isGrounded: boolean;
    distanceTraveled: number;
    squash: number; // >1 stretch, <1 squash
  }) => void;
  dispose: () => void;
}

/**
 * Composite 12+ part third-person Maratha traveler / Mavala explorer.
 * Pivots strictly at bottom center (y = 0) so feet sit flush on terrain.
 */
export function createPlayerCharacter(mats: RaigadMaterials): PlayerRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  const skinMat = track(new THREE.MeshStandardMaterial({ color: 0x9c6b47, roughness: 0.72, metalness: 0 }));
  const tunicMat = track(new THREE.MeshStandardMaterial({ color: 0xe6dfd2, roughness: 0.85, metalness: 0 }));
  const dhotiMat = track(new THREE.MeshStandardMaterial({ color: 0xd5ccb8, roughness: 0.88, metalness: 0 }));
  const leatherMat = track(new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.65, metalness: 0.08 }));
  const beardMat = track(new THREE.MeshStandardMaterial({ color: 0x221a16, roughness: 0.9, metalness: 0 }));

  const root = new THREE.Group();
  root.name = 'MarathaExplorer';

  // Soft grounded contact shadow disc
  const shadowGeo = track(new THREE.CircleGeometry(0.68, 20));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowDisc = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadowDisc.position.y = 0.025;
  shadowDisc.renderOrder = 1;
  root.add(shadowDisc);

  const body = new THREE.Group();
  root.add(body);

  // Legs (pivoted at hip y = 0.92)
  const legGeo = track(new THREE.CylinderGeometry(0.11, 0.085, 0.64, 10));
  const bootGeo = track(new THREE.BoxGeometry(0.16, 0.12, 0.28));

  const createLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.16, 0.9, 0);
    const upper = new THREE.Mesh(legGeo, dhotiMat);
    upper.position.y = -0.32;
    upper.castShadow = true;
    leg.add(upper);

    const shinGeo = track(new THREE.CylinderGeometry(0.08, 0.068, 0.34, 8));
    const shin = new THREE.Mesh(shinGeo, skinMat);
    shin.position.y = -0.66;
    shin.castShadow = true;
    leg.add(shin);

    const boot = new THREE.Mesh(bootGeo, leatherMat);
    boot.position.set(0, -0.84, -0.04);
    boot.castShadow = true;
    leg.add(boot);
    return leg;
  };

  const leftLeg = createLeg(-1);
  const rightLeg = createLeg(1);
  body.add(leftLeg, rightLeg);

  // Torso (Angarkha tunic + waist kamarbandh + saffron shoulder drape)
  const waistGeo = track(new THREE.CylinderGeometry(0.24, 0.28, 0.24, 12));
  const waist = new THREE.Mesh(waistGeo, dhotiMat);
  waist.position.y = 0.98;
  waist.castShadow = true;
  body.add(waist);

  const chestGeo = track(new THREE.CylinderGeometry(0.27, 0.22, 0.52, 12));
  const chest = new THREE.Mesh(chestGeo, tunicMat);
  chest.position.y = 1.32;
  chest.castShadow = true;
  body.add(chest);

  // Saffron waist sash (kamarbandh)
  const sashGeo = track(new THREE.CylinderGeometry(0.255, 0.255, 0.12, 12));
  const sash = new THREE.Mesh(sashGeo, mats.saffronCloth);
  sash.position.y = 1.07;
  body.add(sash);

  // Brass waist buckle
  const buckleGeo = track(new THREE.BoxGeometry(0.11, 0.09, 0.06));
  const buckle = new THREE.Mesh(buckleGeo, mats.brass);
  buckle.position.set(0, 1.07, -0.24);
  body.add(buckle);

  // Saffron uparne drape over shoulder
  const drapeGeo = track(new THREE.BoxGeometry(0.14, 0.58, 0.34));
  const drape = new THREE.Mesh(drapeGeo, mats.saffronCloth);
  drape.position.set(-0.18, 1.38, 0.02);
  drape.rotation.z = -0.22;
  body.add(drape);

  // Traditional brass-studded shield (dhal) worn on back
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0, 1.36, 0.27);
  shieldGroup.rotation.x = Math.PI / 2;
  const shieldGeo = track(new THREE.CylinderGeometry(0.28, 0.31, 0.06, 16));
  const shield = new THREE.Mesh(shieldGeo, leatherMat);
  shield.castShadow = true;
  shieldGroup.add(shield);

  const bossGeo = track(new THREE.SphereGeometry(0.055, 8, 8));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const boss = new THREE.Mesh(bossGeo, mats.brass);
    boss.position.set(Math.cos(a) * 0.13, 0.035, Math.sin(a) * 0.13);
    shieldGroup.add(boss);
  }
  const rimGeo = track(new THREE.TorusGeometry(0.28, 0.022, 8, 18));
  rimGeo.rotateX(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, mats.brass);
  rim.position.y = 0.01;
  shieldGroup.add(rim);
  body.add(shieldGroup);

  // Arms
  const armGeo = track(new THREE.CylinderGeometry(0.078, 0.064, 0.56, 8));
  const handGeo = track(new THREE.SphereGeometry(0.068, 8, 8));

  const createArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.31, 1.5, 0);
    const sleeve = new THREE.Mesh(armGeo, tunicMat);
    sleeve.position.y = -0.26;
    sleeve.castShadow = true;
    arm.add(sleeve);

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.y = -0.56;
    arm.add(hand);
    return arm;
  };

  const leftArm = createArm(-1);
  const rightArm = createArm(1);
  body.add(leftArm, rightArm);

  // Trekking wooden staff in right hand
  const staffGeo = track(new THREE.CylinderGeometry(0.022, 0.026, 1.68, 6));
  const staff = new THREE.Mesh(staffGeo, mats.teakWood);
  staff.position.set(0.04, -0.35, -0.1);
  staff.rotation.x = 0.12;
  staff.castShadow = true;
  rightArm.add(staff);

  const staffCapGeo = track(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 6));
  const staffCap = new THREE.Mesh(staffCapGeo, mats.brass);
  staffCap.position.set(0.04, 0.48, -0.2);
  rightArm.add(staffCap);

  // Head & Neck
  const neckGeo = track(new THREE.CylinderGeometry(0.08, 0.095, 0.14, 8));
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.y = 1.62;
  body.add(neck);

  const headGeo = track(new THREE.SphereGeometry(0.165, 12, 12));
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 1.77;
  head.castShadow = true;
  body.add(head);

  // Subtle beard/mustache contour
  const beardGeo = track(new THREE.BoxGeometry(0.16, 0.06, 0.08));
  const beard = new THREE.Mesh(beardGeo, beardMat);
  beard.position.set(0, 1.71, -0.14);
  body.add(beard);

  // Iconic Maratha saffron Pheta turban
  const phetaGroup = new THREE.Group();
  phetaGroup.position.set(0, 1.88, 0.01);
  const phetaBaseGeo = track(new THREE.TorusGeometry(0.165, 0.088, 10, 16));
  phetaBaseGeo.rotateX(Math.PI / 2 - 0.12);
  const phetaBase = new THREE.Mesh(phetaBaseGeo, mats.saffronCloth);
  phetaBase.castShadow = true;
  phetaGroup.add(phetaBase);

  const phetaCrownGeo = track(new THREE.SphereGeometry(0.165, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));
  const phetaCrown = new THREE.Mesh(phetaCrownGeo, mats.saffronCloth);
  phetaCrown.position.y = 0.02;
  phetaGroup.add(phetaCrown);

  // Side fold accent
  const foldGeo = track(new THREE.BoxGeometry(0.09, 0.11, 0.2));
  const fold = new THREE.Mesh(foldGeo, mats.saffronCloth);
  fold.position.set(0.12, 0.07, -0.05);
  fold.rotation.z = -0.3;
  phetaGroup.add(fold);

  // Brass ornament pin on turban front
  const pinGeo = track(new THREE.SphereGeometry(0.026, 8, 8));
  const pin = new THREE.Mesh(pinGeo, mats.brass);
  pin.position.set(0, 0.05, -0.22);
  phetaGroup.add(pin);

  // Fluttering cloth tail behind turban
  const tailGeo = track(new THREE.PlaneGeometry(0.12, 0.42, 1, 4));
  tailGeo.translate(0, -0.21, 0);
  const phetaTail = new THREE.Mesh(tailGeo, mats.saffronCloth);
  phetaTail.position.set(0.03, 0.01, 0.21);
  phetaTail.rotation.x = 0.26;
  phetaGroup.add(phetaTail);

  body.add(phetaGroup);

  let currentSquash = 1;
  let currentCrouch = 0;
  let currentClimb = 0;

  return {
    root,
    body,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    phetaTail,
    shadowDisc,
    updateAnimation: ({ dt, elapsed, speed, isRunning, isCrouching, isClimbing = false, isGrounded, distanceTraveled, squash }) => {
      const k = 1 - Math.exp(-12 * dt);
      currentSquash += (squash - currentSquash) * k;
      currentCrouch += ((isCrouching ? 1 : 0) - currentCrouch) * k;
      const climbingActive = isClimbing && speed > 0.35 && isGrounded;
      currentClimb += ((climbingActive ? 1 : 0) - currentClimb) * (1 - Math.exp(-7 * dt));

      const invXZ = 1 / Math.sqrt(Math.max(0.5, currentSquash));
      body.scale.set(invXZ, currentSquash * (1 - currentCrouch * 0.24), invXZ);

      const moveFactor = Math.min(1, speed / (isRunning ? 7.5 : 4.2));
      const stride = distanceTraveled * (isRunning ? 1.38 : climbingActive ? 2.0 : 1.72);
      const baseAmp = isGrounded ? (isRunning ? 0.68 : 0.45) * moveFactor : 0.22;
      const climbBoost = currentClimb * 0.28 * moveFactor;
      const swingAmp = baseAmp + climbBoost;

      leftLeg.rotation.x = Math.sin(stride) * swingAmp + currentClimb * 0.22;
      rightLeg.rotation.x = -Math.sin(stride) * swingAmp + currentClimb * 0.22;
      leftArm.rotation.x = -Math.sin(stride) * swingAmp * 0.85 - currentClimb * 0.26;
      // Right arm plants trekking staff firmly forward while climbing steps
      rightArm.rotation.x = Math.sin(stride) * swingAmp * (0.45 - currentClimb * 0.16) + moveFactor * 0.12 + currentClimb * 0.42;

      // Subtle distance-synced body bob + idle breathing + steeper forward climb lean
      const bob = isGrounded ? Math.abs(Math.sin(stride)) * (0.055 + currentClimb * 0.04) * moveFactor : 0;
      const breath = Math.sin(elapsed * (2.1 + currentClimb * 1.4)) * (0.014 + currentClimb * 0.01);
      body.position.y = bob + breath - currentCrouch * 0.12;
      body.rotation.x = (isRunning ? moveFactor * 0.12 : moveFactor * 0.04) + currentClimb * 0.2;

      // Wind flutter on saffron pheta tail
      phetaTail.rotation.x = 0.24 + moveFactor * 0.55 + currentClimb * 0.22 + Math.sin(elapsed * 5.2) * 0.14;
      phetaTail.rotation.z = Math.sin(elapsed * 3.8 + 0.5) * (0.08 + moveFactor * 0.12);
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
