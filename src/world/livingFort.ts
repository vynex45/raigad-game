import * as THREE from 'three';
import { FORT_NPCS, type NpcDef, type NpcId } from '../game/npcs';
import { getTerrainHeight } from '../game/terrain';
import type { RaigadMaterials } from './textures';

export interface LivingNpcActor {
  def: NpcDef;
  root: THREE.Group;
  body: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  questMarker: THREE.Mesh;
  basePos: THREE.Vector2;
  endPos: THREE.Vector2 | null;
  patrolPhase: number;
}

export interface LivingFortSystem {
  group: THREE.Group;
  actors: LivingNpcActor[];
  update: (
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    activeQuestTargetNpcId: NpcId | null,
  ) => void;
  dispose: () => void;
}

/**
 * Builds the living population of Raigad Fort:
 * Mavala guards with spears & dhal shields, Village Elder, Nagarkhana drummer with twin
 * copper kettledrums, Bazaar merchant, water keeper with brass pot, and Jagdishwar priest.
 */
export function buildLivingFort(mats: RaigadMaterials): LivingFortSystem {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  const group = new THREE.Group();
  group.name = 'LivingFortNPCs';

  // Shared geometry primitives across all 10 NPCs for lightweight draw overhead
  const shadowGeo = track(new THREE.CircleGeometry(0.62, 16));
  shadowGeo.rotateX(-Math.PI / 2);
  const legGeo = track(new THREE.CylinderGeometry(0.1, 0.082, 0.62, 8));
  const shinGeo = track(new THREE.CylinderGeometry(0.075, 0.064, 0.34, 8));
  const bootGeo = track(new THREE.BoxGeometry(0.15, 0.11, 0.25));
  const waistGeo = track(new THREE.CylinderGeometry(0.23, 0.27, 0.23, 10));
  const chestGeo = track(new THREE.CylinderGeometry(0.26, 0.21, 0.5, 10));
  const sashGeo = track(new THREE.CylinderGeometry(0.245, 0.245, 0.11, 10));
  const drapeGeo = track(new THREE.BoxGeometry(0.12, 0.52, 0.32));
  const armGeo = track(new THREE.CylinderGeometry(0.072, 0.06, 0.54, 8));
  const handGeo = track(new THREE.SphereGeometry(0.064, 8, 8));
  const neckGeo = track(new THREE.CylinderGeometry(0.076, 0.09, 0.13, 8));
  const headGeo = track(new THREE.SphereGeometry(0.158, 10, 10));
  const phetaBaseGeo = track(new THREE.TorusGeometry(0.16, 0.082, 8, 14));
  phetaBaseGeo.rotateX(Math.PI / 2 - 0.12);
  const phetaCrownGeo = track(new THREE.SphereGeometry(0.158, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55));
  const beardGeo = track(new THREE.BoxGeometry(0.14, 0.055, 0.07));
  const markerGeo = track(new THREE.OctahedronGeometry(0.22, 0));

  const skinMat = track(new THREE.MeshStandardMaterial({ color: 0x9b6b46, roughness: 0.72, metalness: 0 }));
  const leatherMat = track(new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.65, metalness: 0.08 }));
  const beardMat = track(new THREE.MeshStandardMaterial({ color: 0x221a16, roughness: 0.9, metalness: 0 }));
  const markerMat = track(new THREE.MeshBasicMaterial({ color: 0xffc857 }));
  const copperDrumMat = track(new THREE.MeshStandardMaterial({ color: 0x9e532b, roughness: 0.42, metalness: 0.62 }));
  const drumHideMat = track(new THREE.MeshStandardMaterial({ color: 0xdccbb0, roughness: 0.85, metalness: 0 }));
  const sackMat = track(new THREE.MeshStandardMaterial({ color: 0xb08b57, roughness: 0.92, metalness: 0 }));

  const actors: LivingNpcActor[] = FORT_NPCS.map((def, idx) => {
    const tunicMat = track(new THREE.MeshStandardMaterial({ color: def.tunicColor, roughness: 0.85, metalness: 0 }));
    const dhotiMat = track(new THREE.MeshStandardMaterial({ color: def.dhotiColor, roughness: 0.88, metalness: 0 }));
    const turbanMat = track(new THREE.MeshStandardMaterial({ color: def.turbanColor, roughness: 0.82, metalness: 0 }));

    const root = new THREE.Group();
    root.name = `Npc_${def.id}`;
    const startY = getTerrainHeight(def.x, def.z);
    root.position.set(def.x, startY, def.z);
    root.rotation.y = def.yaw;

    const shadow = new THREE.Mesh(shadowGeo, mats.contactShadow);
    shadow.position.y = 0.025;
    shadow.renderOrder = 1;
    root.add(shadow);

    const body = new THREE.Group();
    root.add(body);

    const makeLeg = (side: number) => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.15, 0.88, 0);
      const upper = new THREE.Mesh(legGeo, dhotiMat);
      upper.position.y = -0.31;
      upper.castShadow = true;
      leg.add(upper);
      const shin = new THREE.Mesh(shinGeo, skinMat);
      shin.position.y = -0.64;
      leg.add(shin);
      const boot = new THREE.Mesh(bootGeo, leatherMat);
      boot.position.set(0, -0.82, -0.03);
      leg.add(boot);
      return leg;
    };
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    body.add(leftLeg, rightLeg);

    const waist = new THREE.Mesh(waistGeo, dhotiMat);
    waist.position.y = 0.96;
    waist.castShadow = true;
    body.add(waist);

    const chest = new THREE.Mesh(chestGeo, tunicMat);
    chest.position.y = 1.29;
    chest.castShadow = true;
    body.add(chest);

    const sash = new THREE.Mesh(sashGeo, turbanMat);
    sash.position.y = 1.05;
    body.add(sash);

    const drape = new THREE.Mesh(drapeGeo, def.role === 'priest' ? mats.limePlaster : turbanMat);
    drape.position.set(-0.17, 1.34, 0.02);
    drape.rotation.z = -0.2;
    body.add(drape);

    const makeArm = (side: number) => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.29, 1.46, 0);
      const sleeve = new THREE.Mesh(armGeo, tunicMat);
      sleeve.position.y = -0.25;
      sleeve.castShadow = true;
      arm.add(sleeve);
      const hand = new THREE.Mesh(handGeo, skinMat);
      hand.position.y = -0.54;
      arm.add(hand);
      return arm;
    };
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    body.add(leftArm, rightArm);

    // Head & iconic Maratha Pagdi / Pheta
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.6, 0);
    const neck = new THREE.Mesh(neckGeo, skinMat);
    neck.position.y = 0.02;
    headGroup.add(neck);
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 0.16;
    head.castShadow = true;
    headGroup.add(head);

    if (def.role === 'guard' || def.role === 'elder' || def.role === 'merchant') {
      const beard = new THREE.Mesh(beardGeo, beardMat);
      beard.position.set(0, 0.1, -0.13);
      headGroup.add(beard);
    }

    const phetaBase = new THREE.Mesh(phetaBaseGeo, turbanMat);
    phetaBase.position.y = 0.27;
    phetaBase.castShadow = true;
    headGroup.add(phetaBase);
    const phetaCrown = new THREE.Mesh(phetaCrownGeo, turbanMat);
    phetaCrown.position.y = 0.29;
    headGroup.add(phetaCrown);
    body.add(headGroup);

    // Role-specific historic props
    if (def.role === 'guard') {
      // Long Maratha iron-tipped spear (Bhala) in right hand
      const shaftGeo = track(new THREE.CylinderGeometry(0.02, 0.024, 2.35, 6));
      const shaft = new THREE.Mesh(shaftGeo, mats.teakWood);
      shaft.position.set(0.04, 0.16, -0.12);
      shaft.castShadow = true;
      rightArm.add(shaft);
      const spearGeo = track(new THREE.ConeGeometry(0.055, 0.34, 6));
      const spear = new THREE.Mesh(spearGeo, mats.ironGateMat);
      spear.position.set(0.04, 1.48, -0.12);
      rightArm.add(spear);

      // Round brass-studded dhal shield on back
      const dhal = new THREE.Group();
      dhal.position.set(0, 1.34, 0.25);
      dhal.rotation.x = Math.PI / 2;
      const dDisc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.26, 0.29, 0.055, 14)), leatherMat);
      dhal.add(dDisc);
      const dRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.26, 0.02, 6, 16)), mats.brass);
      dRim.rotation.x = Math.PI / 2;
      dhal.add(dRim);
      body.add(dhal);
    } else if (def.role === 'elder') {
      // Curved wooden walking staff
      const cane = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.026, 1.38, 6)), mats.teakWood);
      cane.position.set(0.04, -0.34, -0.1);
      cane.castShadow = true;
      rightArm.add(cane);
    } else if (def.role === 'drummer') {
      // Drumsticks in hands
      [leftArm, rightArm].forEach((a) => {
        const stick = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.018, 0.42, 6)), mats.teakWood);
        stick.position.set(0, -0.45, -0.2);
        stick.rotation.x = 1.05;
        a.add(stick);
      });
      // Pair of ceremonial Nagara kettledrums resting right in front of the Nagarchi
      [-0.42, 0.42].forEach((dx, di) => {
        const rTop = di === 0 ? 0.42 : 0.34;
        const drum = new THREE.Mesh(
          track(new THREE.CylinderGeometry(rTop, rTop * 0.45, 0.56, 14)),
          copperDrumMat,
        );
        drum.position.set(dx, 0.3, -0.78);
        drum.castShadow = true;
        root.add(drum);
        const hide = new THREE.Mesh(
          track(new THREE.CylinderGeometry(rTop * 0.96, rTop * 0.96, 0.03, 14)),
          drumHideMat,
        );
        hide.position.set(dx, 0.59, -0.78);
        root.add(hide);
      });
    } else if (def.role === 'merchant') {
      // Pair of spice/grain cloth sacks resting beside the merchant
      [-0.55, 0.52].forEach((sx, si) => {
        const sack = new THREE.Mesh(track(new THREE.SphereGeometry(0.32 + si * 0.05, 8, 7)), sackMat);
        sack.scale.set(1.0, 1.25, 0.9);
        sack.position.set(sx, 0.34, -0.25);
        sack.castShadow = true;
        root.add(sack);
      });
    } else if (def.role === 'villager') {
      // Traditional brass water vessel (ghagar / kalash) near Gangasagar water keeper
      if (def.id === 'gangasagar_villager') {
        const pot = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 10, 8)), mats.brass);
        pot.position.set(0.38, 0.24, -0.25);
        pot.castShadow = true;
        root.add(pot);
        const neckPot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.11, 0.14, 8)), mats.brass);
        neckPot.position.set(0.38, 0.47, -0.25);
        root.add(neckPot);
      }
    } else if (def.role === 'priest') {
      // Brass pooja plate held softly in front with glowing diya flame
      const plate = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 12)), mats.brass);
      plate.position.set(0, -0.42, -0.26);
      rightArm.add(plate);
      const diya = new THREE.Mesh(track(new THREE.SphereGeometry(0.045, 6, 6)), mats.flame);
      diya.position.set(0, -0.37, -0.26);
      rightArm.add(diya);
    }

    // Subtle golden floating quest objective diamond (visible only when NPC is the active pilgrimage objective)
    const questMarker = new THREE.Mesh(markerGeo, markerMat);
    questMarker.position.set(0, 2.55, 0);
    questMarker.visible = false;
    root.add(questMarker);

    group.add(root);

    return {
      def,
      root,
      body,
      headGroup,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      questMarker,
      basePos: new THREE.Vector2(def.x, def.z),
      endPos:
        typeof def.patrolEndX === 'number' && typeof def.patrolEndZ === 'number'
          ? new THREE.Vector2(def.patrolEndX, def.patrolEndZ)
          : null,
      patrolPhase: idx * 1.15,
    };
  });

  const update = (
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    activeQuestTargetNpcId: NpcId | null,
  ) => {
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      const distToPlayer = Math.hypot(playerX - a.root.position.x, playerZ - a.root.position.z);

      // Slow gentle patrol loop unless player is standing right beside the NPC talking
      let isWalking = false;
      if (a.endPos && distToPlayer > 4.2) {
        a.patrolPhase += dt * 0.24;
        const raw = 0.5 + 0.5 * Math.sin(a.patrolPhase);
        const dirSign = Math.cos(a.patrolPhase) >= 0 ? 1 : -1;
        const nx = THREE.MathUtils.lerp(a.basePos.x, a.endPos.x, raw);
        const nz = THREE.MathUtils.lerp(a.basePos.y, a.endPos.y, raw);
        const ny = getTerrainHeight(nx, nz);
        const dx = (a.endPos.x - a.basePos.x) * dirSign;
        const dz = (a.endPos.y - a.basePos.y) * dirSign;
        a.root.position.set(nx, ny, nz);
        const targetYaw = Math.atan2(-dx, -dz);
        const diff = Math.atan2(Math.sin(targetYaw - a.root.rotation.y), Math.cos(targetYaw - a.root.rotation.y));
        a.root.rotation.y += diff * Math.min(1, dt * 4);
        isWalking = true;
      } else if (distToPlayer < 7.5) {
        // Turn smoothly to greet approaching traveler
        const targetYaw = Math.atan2(a.root.position.x - playerX, a.root.position.z - playerZ);
        const diff = Math.atan2(Math.sin(targetYaw - a.root.rotation.y), Math.cos(targetYaw - a.root.rotation.y));
        a.root.rotation.y += diff * Math.min(1, dt * 3.5);
      }

      // Idle breathing + walking stride + gentle greeting arm motion
      const breath = Math.sin(elapsed * 2.0 + i * 0.9) * 0.015;
      a.body.position.y = breath;

      if (isWalking) {
        const stride = elapsed * 4.2 + i;
        const amp = 0.34;
        a.leftLeg.rotation.x = Math.sin(stride) * amp;
        a.rightLeg.rotation.x = -Math.sin(stride) * amp;
        a.leftArm.rotation.x = -Math.sin(stride) * amp * 0.7;
        a.rightArm.rotation.x = a.def.role === 'guard' ? 0.08 : Math.sin(stride) * amp * 0.6;
      } else if (a.def.role === 'drummer') {
        const beat = Math.abs(Math.sin(elapsed * 3.1 + i));
        a.leftArm.rotation.x = -0.35 - beat * 0.45;
        a.rightArm.rotation.x = -0.35 - Math.abs(Math.cos(elapsed * 3.1 + i)) * 0.45;
        a.leftLeg.rotation.x = 0;
        a.rightLeg.rotation.x = 0;
      } else {
        a.leftLeg.rotation.x = THREE.MathUtils.lerp(a.leftLeg.rotation.x, 0, Math.min(1, dt * 6));
        a.rightLeg.rotation.x = THREE.MathUtils.lerp(a.rightLeg.rotation.x, 0, Math.min(1, dt * 6));
        const greetRaise = distToPlayer < 4.8 && a.def.role !== 'guard' ? -0.52 + Math.sin(elapsed * 3.0) * 0.06 : 0;
        a.leftArm.rotation.x = THREE.MathUtils.lerp(a.leftArm.rotation.x, greetRaise, Math.min(1, dt * 5));
        a.rightArm.rotation.x = THREE.MathUtils.lerp(
          a.rightArm.rotation.x,
          a.def.role === 'priest' ? -0.25 : 0,
          Math.min(1, dt * 5),
        );
      }

      // Subtle head nod
      a.headGroup.rotation.x = Math.sin(elapsed * 1.4 + i) * 0.035;

      // Active quest objective marker animation
      const isQuestTarget = activeQuestTargetNpcId === a.def.id;
      a.questMarker.visible = isQuestTarget;
      if (isQuestTarget) {
        a.questMarker.position.y = 2.52 + Math.sin(elapsed * 3.6) * 0.14;
        a.questMarker.rotation.y = elapsed * 2.1;
      }
    }
  };

  return {
    group,
    actors,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
