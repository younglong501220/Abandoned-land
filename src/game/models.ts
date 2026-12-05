import * as THREE from "three";
import type { ProceduralTextures } from "./textures";
import type { EnemyType, TowerType } from "./types";

export interface TowerVisual {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  spinPart: THREE.Object3D | null;
  swayPart: THREE.Object3D | null;
  haloRing: THREE.Mesh | null;
  taijiHalo: THREE.Mesh;
  selectRing: THREE.Mesh;
}

export interface EnemyVisual {
  group: THREE.Group;
  hpBar: THREE.Group;
  hpFill: THREE.Mesh;
  chainGroup: THREE.Group | null;
}

export interface JudgeAltarVisual {
  altar: THREE.Group;
  judgeGroup: THREE.Group;
  judgeBrush: THREE.Group;
  altarRing: THREE.Mesh;
}

export function buildTowerMeshGroup(
  type: TowerType,
  star: number,
  tex: ProceduralTextures
): TowerVisual {
  const root = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.1),
    new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const pedMat = new THREE.MeshStandardMaterial({
    color: star === 3 ? 0x453512 : star === 2 ? 0x2d3840 : 0x202726,
    roughness: star === 3 ? 0.35 : 0.72,
    metalness: star === 3 ? 0.75 : 0.35,
  });
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.88, 0.26, 8), pedMat);
  ped.position.y = 0.13;
  ped.castShadow = true;
  ped.receiveShadow = true;
  root.add(ped);

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.26;
  root.add(bodyGroup);

  let spinPart: THREE.Object3D | null = null;
  let swayPart: THREE.Object3D | null = null;

  if (type === "paperboy") {
    const redMat = new THREE.MeshStandardMaterial({ color: 0xb81d24, roughness: 0.78 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x1d7a4c, roughness: 0.75 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2ece1, roughness: 0.85 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.6 });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 0.75, 8), redMat);
    torso.position.y = 0.4;
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.18, 8), greenMat);
    sash.position.y = 0.42;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), skinMat);
    head.position.y = 0.98;

    const blushMat = new THREE.MeshBasicMaterial({ color: 0xe63946 });
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), blushMat);
    b1.position.set(-0.14, 0.94, 0.23);
    const b2 = b1.clone();
    b2.position.x = 0.14;

    const bun1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), blackMat);
    bun1.position.set(-0.22, 1.2, 0);
    const bun2 = bun1.clone();
    bun2.position.x = 0.22;

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), greenMat);
    armL.position.set(-0.34, 0.55, 0.12);
    armL.rotation.x = -0.8;
    const armR = armL.clone();
    armR.position.x = 0.34;
    const talisman = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.26, 0.03),
      new THREE.MeshBasicMaterial({ color: 0xffe047 })
    );
    talisman.position.set(0.34, 0.65, 0.36);

    bodyGroup.add(torso, sash, head, b1, b2, bun1, bun2, armL, armR, talisman);
  } else if (type === "whitefox") {
    const furMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fa, roughness: 0.65 });
    const earTipMat = new THREE.MeshStandardMaterial({ color: 0xe05263, roughness: 0.55 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x62f2ff });

    const body = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.85, 8), furMat);
    body.position.y = 0.43;
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), furMat);
    chest.position.set(0, 0.58, 0.12);

    const head = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.48, 8), furMat);
    head.rotation.x = Math.PI * 0.45;
    head.position.set(0, 0.92, 0.18);

    const ear1 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 6), earTipMat);
    ear1.position.set(-0.15, 1.15, 0.06);
    const ear2 = ear1.clone();
    ear2.position.x = 0.15;

    const eye1 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeMat);
    eye1.position.set(-0.1, 0.96, 0.34);
    const eye2 = eye1.clone();
    eye2.position.x = 0.1;

    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.22, -0.22);
    const t1 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), furMat);
    t1.position.set(0, 0.18, -0.18);
    const t2 = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 10), furMat);
    t2.position.set(0, 0.45, -0.35);
    const t3 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.45, 8), furMat);
    t3.position.set(0, 0.72, -0.45);
    t3.rotation.x = -0.35;
    tailGroup.add(t1, t2, t3);
    swayPart = tailGroup;

    bodyGroup.add(body, chest, head, ear1, ear2, eye1, eye2, tailGroup);
  } else if (type === "wuchang") {
    // 仿照台灣城隍廟「七爺八爺」神像造型
    const whiteRobeMat = new THREE.MeshStandardMaterial({ color: 0xf1efe8, roughness: 0.74 });
    const blackRobeMat = new THREE.MeshStandardMaterial({ color: 0x16191d, roughness: 0.55, metalness: 0.2 });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.85,
      roughness: 0.22,
    });
    const whiteSkinMat = new THREE.MeshStandardMaterial({ color: 0xf3eee6, roughness: 0.7 });
    const blackSkinMat = new THREE.MeshStandardMaterial({ color: 0x222024, roughness: 0.65 });
    const tongueMat = new THREE.MeshStandardMaterial({ color: 0xc91e2b, roughness: 0.45 });

    // --- 七爺 (謝將軍 / 白無常)：高瘦白袍、高帽「一見大吉」、吐長紅舌、手持羽扇 ---
    const qiye = new THREE.Group();
    qiye.position.set(-0.34, 0, 0.04);

    const qSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.29, 1.18, 8), whiteRobeMat);
    qSkirt.position.y = 0.59;
    const qCollar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 6, 12), goldTrimMat);
    qCollar.rotation.x = Math.PI / 2;
    qCollar.position.y = 1.16;
    const qBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.09, 8), goldTrimMat);
    qBelt.position.y = 0.76;

    const qHead = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.26), whiteSkinMat);
    qHead.position.y = 1.35;

    // 七爺雙眼與長紅舌頭
    const qEyeMat = new THREE.MeshBasicMaterial({ color: 0x151515 });
    const qEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), qEyeMat);
    qEyeL.position.set(-0.06, 1.39, 0.13);
    const qEyeR = qEyeL.clone();
    qEyeR.position.x = 0.06;
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.28, 0.04), tongueMat);
    tongue.position.set(0, 1.16, 0.15);
    tongue.rotation.x = -0.15;

    // 七爺白高帽 +「一見大吉」字牌
    const qHat = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.62, 8), whiteRobeMat);
    qHat.position.y = 1.8;
    const qHatPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.5),
      new THREE.MeshBasicMaterial({ map: tex.qiyehHat })
    );
    qHatPlaque.position.set(0, 1.8, 0.135);

    // 寬袖與羽扇
    const qSleeveL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.42, 0.16), whiteRobeMat);
    qSleeveL.position.set(-0.23, 0.96, 0.1);
    qSleeveL.rotation.x = -0.5;
    const qFan = new THREE.Mesh(
      new THREE.CircleGeometry(0.22, 10, 0, Math.PI * 1.15),
      new THREE.MeshStandardMaterial({ color: 0xfaf7ef, side: THREE.DoubleSide, roughness: 0.8 })
    );
    qFan.position.set(-0.25, 1.05, 0.28);
    qFan.rotation.y = 0.35;

    qiye.add(qSkirt, qCollar, qBelt, qHead, qEyeL, qEyeR, tongue, qHat, qHatPlaque, qSleeveL, qFan);

    // --- 八爺 (范將軍 / 黑無常)：矮壯黑袍金甲、黑面怒目、手持「善惡分明」令牌與鐵鏈 ---
    const baye = new THREE.Group();
    baye.position.set(0.32, 0, -0.02);

    const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.34, 0.78, 8), blackRobeMat);
    bBody.position.y = 0.39;
    const bArmor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.36), goldTrimMat);
    bArmor.position.y = 0.62;
    const bBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.08, 8), goldTrimMat);
    bBelt.position.y = 0.44;

    const bHead = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.28), blackSkinMat);
    bHead.position.y = 0.95;

    // 怒目金睛
    const bEyeMat = new THREE.MeshBasicMaterial({ color: 0xffd24d });
    const bEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), bEyeMat);
    bEyeL.position.set(-0.075, 0.98, 0.145);
    const bEyeR = bEyeL.clone();
    bEyeR.position.x = 0.075;

    // 圓頂黑金官帽
    const bHat = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.22, 8), blackRobeMat);
    bHat.position.y = 1.19;
    const bHatBand = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 12), goldTrimMat);
    bHatBand.rotation.x = Math.PI / 2;
    bHatBand.position.y = 1.12;

    // 手持「善惡分明」令牌與鐵鎖鏈擺動部位
    const tabletGroup = new THREE.Group();
    tabletGroup.position.set(0.28, 0.66, 0.18);
    const tablet = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.46, 0.06),
      new THREE.MeshStandardMaterial({ map: tex.bayehPlaque, roughness: 0.5 })
    );
    tablet.position.y = 0.16;
    const chainRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.09, 0.025, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0x626b73, metalness: 0.85, roughness: 0.3 })
    );
    chainRing1.position.set(-0.08, -0.18, 0.04);
    const chainRing2 = chainRing1.clone();
    chainRing2.position.set(-0.08, -0.32, 0.06);
    chainRing2.rotation.y = Math.PI / 2;
    tabletGroup.add(tablet, chainRing1, chainRing2);
    swayPart = tabletGroup;

    baye.add(bBody, bArmor, bBelt, bHead, bEyeL, bEyeR, bHat, bHatBand, tabletGroup);

    bodyGroup.add(qiye, baye);
  } else {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xe6b832,
      emissive: 0x6b4a04,
      emissiveIntensity: 0.35,
      metalness: 0.88,
      roughness: 0.2,
    });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x45351a, metalness: 0.7, roughness: 0.48 });

    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.72, 6), bronzeMat);
      leg.position.set(Math.cos(ang) * 0.42, 0.36, Math.sin(ang) * 0.42);
      bodyGroup.add(leg);
    }

    const mirrorGroup = new THREE.Group();
    mirrorGroup.position.y = 0.95;
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.58, 0.08, 8),
      new THREE.MeshStandardMaterial({
        map: tex.baguaFace,
        metalness: 0.65,
        roughness: 0.25,
        emissive: 0x553b05,
        emissiveIntensity: 0.35,
      })
    );
    disc.rotation.x = Math.PI * 0.28;
    mirrorGroup.add(disc);

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 12), goldMat);
      coin.rotation.x = Math.PI / 2;
      coin.position.set(Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7);
      mirrorGroup.add(coin);
    }
    spinPart = mirrorGroup;
    bodyGroup.add(mirrorGroup);
  }

  // ★ 2星進化：【銀甲護法】
  if (star === 2) {
    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xdbe5ee,
      metalness: 0.86,
      roughness: 0.2,
      emissive: 0x203545,
      emissiveIntensity: 0.35,
    });
    const flagMat = new THREE.MeshStandardMaterial({
      color: 0xaabccc,
      emissive: 0x1a2836,
      roughness: 0.6,
      side: THREE.DoubleSide,
    });

    const chestArmor = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.46), silverMat);
    chestArmor.position.y = 0.62;
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 0.34), silverMat);
    pL.position.set(-0.4, 0.78, 0);
    pL.rotation.z = 0.3;
    const pR = pL.clone();
    pR.position.x = 0.4;
    pR.rotation.z = -0.3;
    bodyGroup.add(chestArmor, pL, pR);

    [-0.26, 0.26].forEach((fx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.25, 6), silverMat);
      pole.position.set(fx, 1.1, -0.32);
      pole.rotation.z = fx < 0 ? 0.22 : -0.22;
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.55), flagMat);
      flag.position.set(fx * 1.35, 1.5, -0.34);
      bodyGroup.add(pole, flag);
    });

    root.scale.setScalar(1.25);
  }

  // ★ 3星進化：【金甲神將】
  let haloRing: THREE.Mesh | null = null;
  if (star === 3) {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      metalness: 0.92,
      roughness: 0.15,
      emissive: 0xb37400,
      emissiveIntensity: 0.52,
    });
    const redFlagMat = new THREE.MeshStandardMaterial({
      color: 0xd92626,
      emissive: 0x550808,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });

    const armor = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.46, 0.52), goldMat);
    armor.position.y = 0.64;
    const pL = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.35, 6), goldMat);
    pL.position.set(-0.45, 0.85, 0);
    pL.rotation.z = 0.55;
    const pR = pL.clone();
    pR.position.x = 0.45;
    pR.rotation.z = -0.55;

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.24, 6), goldMat);
    crown.position.y = 1.35;
    bodyGroup.add(armor, pL, pR, crown);

    [-0.35, -0.14, 0.14, 0.35].forEach((fx, i) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), goldMat);
      pole.position.set(fx, 1.15, -0.35);
      pole.rotation.z = -fx * 0.65;
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.58), redFlagMat);
      flag.position.set(fx * 1.4, 1.62 - (i === 1 || i === 2 ? -0.1 : 0.05), -0.38);
      bodyGroup.add(pole, flag);
    });

    haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.045, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.9 })
    );
    haloRing.position.y = 0.92;
    bodyGroup.add(haloRing);

    root.scale.setScalar(1.5);
  }

  const taijiHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 2.15),
    new THREE.MeshBasicMaterial({
      map: tex.taijiHalo,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  taijiHalo.rotation.x = -Math.PI / 2;
  taijiHalo.position.y = 0.06;
  taijiHalo.visible = false;
  root.add(taijiHalo);

  const selectRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.1, 24),
    new THREE.MeshBasicMaterial({
      color: 0x43f0b6,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  selectRing.rotation.x = -Math.PI / 2;
  selectRing.position.y = 0.08;
  selectRing.visible = false;
  root.add(selectRing);

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj !== taijiHalo && obj !== selectRing && obj !== shadow) {
      obj.castShadow = true;
    }
  });

  return { root, bodyGroup, spinPart, swayPart, haloRing, taijiHalo, selectRing };
}

export function createEnemyModel(type: EnemyType, tex: ProceduralTextures): EnemyVisual {
  const g = new THREE.Group();
  let chainGroup: THREE.Group | null = null;

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(
      type === "oxboss" ? 2.2 : type === "bride" ? 2.1 : 1.25,
      type === "oxboss" ? 2.2 : type === "bride" ? 2.1 : 1.25
    ),
    new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);

  if (type === "ghost") {
    // 清朝朝服殭屍：青灰殭屍臉、獠牙、黃色鎮屍符、紅纓朝冠、藍靛補服與朝珠、平舉雙臂
    const robeMat = new THREE.MeshStandardMaterial({
      color: 0x18233d,
      roughness: 0.72,
      metalness: 0.08,
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.65,
      roughness: 0.35,
    });
    const cuffMat = new THREE.MeshStandardMaterial({ color: 0x101524, roughness: 0.8 });
    const corpseSkinMat = new THREE.MeshStandardMaterial({ color: 0x7b8c79, roughness: 0.8 });
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex.zombieFace,
      roughness: 0.72,
    });

    // 清朝朝服下擺與上身
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.92, 8), robeMat);
    skirt.position.y = 0.48;
    const hemTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.43, 0.08, 8), goldTrimMat);
    hemTrim.position.y = 0.06;

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.38), robeMat);
    torso.position.y = 1.06;

    // 胸前與背後「補子」官階紋飾
    const badgeMat = new THREE.MeshStandardMaterial({ map: tex.qingRankBadge, roughness: 0.5 });
    const badgeFront = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), badgeMat);
    badgeFront.position.set(0, 1.08, 0.195);
    const badgeBack = badgeFront.clone();
    badgeBack.position.z = -0.195;
    badgeBack.rotation.y = Math.PI;

    // 朝珠項鍊與披肩
    const beadChain = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 6, 14), goldTrimMat);
    beadChain.rotation.x = Math.PI * 0.35;
    beadChain.position.set(0, 1.24, 0.1);

    // 殭屍頭顱（正面使用殭屍臉貼圖，側背面屍灰綠皮膚）
    const headMats = [
      corpseSkinMat, // +x
      corpseSkinMat, // -x
      corpseSkinMat, // +y
      corpseSkinMat, // -y
      faceMat,       // +z 正臉
      corpseSkinMat, // -z
    ];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.44), headMats);
    head.position.y = 1.58;

    // 立體突出雙白獠牙（讓3D各角度皆清晰可見殭屍牙）
    const fangMat = new THREE.MeshBasicMaterial({ color: 0xf9f8f2 });
    const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 5), fangMat);
    fangL.rotation.x = Math.PI;
    fangL.position.set(-0.08, 1.42, 0.23);
    const fangR = fangL.clone();
    fangR.position.x = 0.08;

    // 清朝官帽（寬簷黑帽 + 紅纓絲穗 + 紅頂戴）
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.65 });
    const redTasselMat = new THREE.MeshStandardMaterial({ color: 0xb81d24, roughness: 0.6 });
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.06, 12), hatMat);
    hatBrim.position.y = 1.82;
    const hatDome = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.24, 10), redTasselMat);
    hatDome.position.y = 1.94;
    const hatButton = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), goldTrimMat);
    hatButton.position.y = 2.08;

    // 額前懸垂黃色鎮屍符（微偏右額，讓雙眼與獠牙依然清楚外露）
    const talisman = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 0.34),
      new THREE.MeshBasicMaterial({ map: tex.zombieTalisman, side: THREE.DoubleSide })
    );
    talisman.position.set(0.06, 1.68, 0.25);
    talisman.rotation.x = -0.14;

    // 殭屍平舉前伸雙臂與青灰雙手
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.56), cuffMat);
    armL.position.set(-0.34, 1.18, 0.26);
    const handL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.16), corpseSkinMat);
    handL.position.set(-0.34, 1.18, 0.58);

    const armR = armL.clone();
    armR.position.x = 0.34;
    const handR = handL.clone();
    handR.position.x = 0.34;

    g.add(
      skirt,
      hemTrim,
      torso,
      badgeFront,
      badgeBack,
      beadChain,
      head,
      fangL,
      fangR,
      hatBrim,
      hatDome,
      hatButton,
      talisman,
      armL,
      handL,
      armR,
      handR
    );
  } else if (type === "bride") {
    const sedanMat = new THREE.MeshStandardMaterial({
      color: 0xb8101c,
      emissive: 0x3b0408,
      roughness: 0.52,
    });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffcf4d, metalness: 0.8, roughness: 0.26 });

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 1.15), sedanMat);
    cabin.position.y = 1.2;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.48, 4), sedanMat);
    roof.position.y = 2.05;
    roof.rotation.y = Math.PI / 4;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), goldMat);
    finial.position.y = 2.34;

    [-0.68, 0.68].forEach((px) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 6), goldMat);
      pole.rotation.x = Math.PI / 2;
      pole.position.set(px, 0.72, 0);
      g.add(pole);
    });

    // 四名逼真抬轎幽鬼：破爛飄浮壽衣、蒼白陰森鬼臉、披散長黑髮、枯瘦鬼爪緊握轎桿
    const shroudMat = new THREE.MeshStandardMaterial({
      color: 0x2a3836,
      emissive: 0x0d211d,
      emissiveIntensity: 0.45,
      roughness: 0.88,
      transparent: true,
      opacity: 0.9,
    });
    const veilMat = new THREE.MeshStandardMaterial({
      color: 0x526b66,
      emissive: 0x163830,
      emissiveIntensity: 0.35,
      roughness: 0.9,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const ghostSkinMat = new THREE.MeshStandardMaterial({ color: 0x8ea39d, roughness: 0.8 });
    const ghostFaceMat = new THREE.MeshStandardMaterial({ map: tex.ghostFace, roughness: 0.75 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x0c0e0f, roughness: 0.92 });
    const headMats = [
      ghostSkinMat,
      ghostSkinMat,
      ghostSkinMat,
      ghostSkinMat,
      ghostFaceMat,
      ghostSkinMat,
    ];

    [
      [-0.76, 1.12],
      [0.76, 1.12],
      [-0.76, -1.12],
      [0.76, -1.12],
    ].forEach(([ix, iz]) => {
      const ghost = new THREE.Group();
      ghost.position.set(ix, 0, iz);

      // 飄浮漸細的破爛幽袍（上寬下窄懸浮感）
      const innerRobe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.07, 0.64, 8), shroudMat);
      innerRobe.position.y = 0.42;
      const outerVeil = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 7, 1, true), veilMat);
      outerVeil.position.y = 0.44;
      outerVeil.rotation.y = ix < 0 ? 0.4 : -0.4;

      // 微微佝僂的上半身與肩部破布
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.2), shroudMat);
      torso.position.set(0, 0.78, 0.03);
      torso.rotation.x = 0.18;

      // 蒼白鬼頭 + 正面陰森鬼臉
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.27, 0.24), headMats);
      head.position.set(0, 1.07, 0.08);
      head.rotation.x = 0.1;

      // 披散長黑髮（後方長髮與兩側垂髮）
      const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.08, 0.27), hairMat);
      hairTop.position.set(0, 1.21, 0.07);
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.48, 0.07), hairMat);
      hairBack.position.set(0, 0.95, -0.06);
      hairBack.rotation.x = 0.15;
      const hairSideL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.16), hairMat);
      hairSideL.position.set(-0.13, 1.0, 0.06);
      const hairSideR = hairSideL.clone();
      hairSideR.position.x = 0.13;

      // 靠向轎桿的一側枯瘦手臂與鬼爪緊扶轎桿，另一側懸垂
      const inwardSign = ix < 0 ? 1 : -1;
      const carryArm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.32, 6), ghostSkinMat);
      carryArm.position.set(inwardSign * 0.1, 0.75, 0.04);
      carryArm.rotation.z = inwardSign * 0.65;
      const claw = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), ghostSkinMat);
      claw.position.set(inwardSign * 0.14, 0.72, 0.05);

      const hangArm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.025, 0.36, 6), shroudMat);
      hangArm.position.set(-inwardSign * 0.16, 0.68, 0.05);
      hangArm.rotation.z = -inwardSign * 0.18;

      ghost.add(
        innerRobe,
        outerVeil,
        torso,
        head,
        hairTop,
        hairBack,
        hairSideL,
        hairSideR,
        carryArm,
        claw,
        hangArm
      );
      g.add(ghost);
    });

    const lanternMat = new THREE.MeshBasicMaterial({ map: tex.xiLantern });
    const lan1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.28), lanternMat);
    lan1.position.set(-0.58, 1.75, 0.65);
    const lan2 = lan1.clone();
    lan2.position.x = 0.58;

    const sedanLight = new THREE.PointLight(0xff1e2d, 2.2, 10);
    sedanLight.position.set(0, 1.8, 0);

    g.add(cabin, roof, finial, lan1, lan2, sedanLight);
  } else {
    // 轎子後方大鬼 / Boss：逼真的地獄魔鬼領主（暗紅肌肉軀幹、巨大蝠翼、雙彎曲魔角、獠牙魔臉、帶刺魔尾、地獄三叉戟）
    const demonSkinMat = new THREE.MeshStandardMaterial({
      color: 0x5c1418,
      roughness: 0.55,
      metalness: 0.15,
    });
    const darkFleshMat = new THREE.MeshStandardMaterial({
      color: 0x2e0b0e,
      roughness: 0.68,
    });
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x151418,
      metalness: 0.72,
      roughness: 0.28,
    });
    const hornMat = new THREE.MeshStandardMaterial({
      color: 0xc2b29b,
      roughness: 0.36,
      metalness: 0.1,
    });
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xff4d1a });
    const demonFaceMat = new THREE.MeshStandardMaterial({
      map: tex.demonFace,
      roughness: 0.55,
    });
    const wingMembraneMat = new THREE.MeshStandardMaterial({
      map: tex.demonWingMembrane,
      roughness: 0.7,
      side: THREE.DoubleSide,
    });
    const chainMat = new THREE.MeshStandardMaterial({
      color: 0x525a61,
      metalness: 0.88,
      roughness: 0.28,
    });

    // 雙腿與反曲魔蹄
    [-0.3, 0.3].forEach((lx) => {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.62, 8), demonSkinMat);
      thigh.position.set(lx, 0.74, 0.04);
      thigh.rotation.x = -0.25;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.54, 8), darkFleshMat);
      shin.position.set(lx, 0.34, -0.02);
      shin.rotation.x = 0.22;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.16, 6), obsidianMat);
      hoof.position.set(lx, 0.08, 0.06);
      const kneeSpike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 5), obsidianMat);
      kneeSpike.rotation.x = Math.PI / 3;
      kneeSpike.position.set(lx, 0.56, 0.22);
      g.add(thigh, shin, hoof, kneeSpike);
    });

    // 腰胯與黑曜石戰甲裙帶
    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.32, 0.36, 8), obsidianMat);
    pelvis.position.y = 1.02;

    // 魁梧寬厚肌肉上身（胸肌分塊 + 腹肌 + 胸口地獄熔岩核心）
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.4, 0.96, 8), demonSkinMat);
    torso.position.y = 1.62;
    const pecL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.24), demonSkinMat);
    pecL.position.set(-0.24, 1.82, 0.34);
    pecL.rotation.y = 0.16;
    const pecR = pecL.clone();
    pecR.position.x = 0.24;
    pecR.rotation.y = -0.16;
    const coreEmber = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), emberMat);
    coreEmber.position.set(0, 1.78, 0.46);

    // 尖刺黑曜石雙肩甲
    [-0.72, 0.72].forEach((sx) => {
      const sign = Math.sign(sx);
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), obsidianMat);
      pauldron.position.set(sx, 2.02, 0);
      pauldron.rotation.z = -sign * 0.35;
      const spike1 = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.42, 6), obsidianMat);
      spike1.position.set(sx + sign * 0.14, 2.34, 0);
      spike1.rotation.z = -sign * 0.45;
      const spike2 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 6), obsidianMat);
      spike2.position.set(sx + sign * 0.26, 2.18, -0.12);
      spike2.rotation.z = -sign * 0.85;
      g.add(pauldron, spike1, spike2);
    });

    // 猙獰魔鬼頭顱（正面 demonFace 貼圖 + 凸出下顎 + 立體獠牙 + 雙曲魔角）
    const headMats = [
      demonSkinMat,
      demonSkinMat,
      demonSkinMat,
      demonSkinMat,
      demonFaceMat,
      darkFleshMat,
    ];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.6, 0.58), headMats);
    head.position.set(0, 2.42, 0.14);

    // 凸出魔顎與立體獠牙
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.3), darkFleshMat);
    jaw.position.set(0, 2.16, 0.3);
    const fangMat = new THREE.MeshBasicMaterial({ color: 0xf4ebd9 });
    [-0.14, 0.14].forEach((fx) => {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 5), fangMat);
      fang.position.set(fx, 2.28, 0.45);
      g.add(fang);
    });

    // 雙段彎曲大魔角
    [-1, 1].forEach((side) => {
      const hornBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.44, 8), hornMat);
      hornBase.position.set(side * 0.34, 2.74, 0.1);
      hornBase.rotation.z = -side * 0.55;
      hornBase.rotation.x = -0.25;

      const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 8), hornMat);
      hornTip.position.set(side * 0.54, 3.06, -0.06);
      hornTip.rotation.z = -side * 0.18;
      hornTip.rotation.x = -0.55;
      g.add(hornBase, hornTip);
    });

    // 巨大惡魔蝠翼（雙側翼骨 + 脈絡翼膜）
    [-1, 1].forEach((side) => {
      const wing = new THREE.Group();
      wing.position.set(side * 0.36, 1.95, -0.32);
      wing.rotation.y = side * 0.38;

      const upperBone = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 1.25, 6), obsidianMat);
      upperBone.position.set(side * 0.48, 0.38, -0.1);
      upperBone.rotation.z = -side * 0.95;

      const tipBone = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, 1.15, 6), obsidianMat);
      tipBone.position.set(side * 1.15, 0.25, -0.18);
      tipBone.rotation.z = side * 0.6;

      const membrane = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.15), wingMembraneMat);
      membrane.position.set(side * 0.78, 0.12, -0.12);
      membrane.rotation.z = side * 0.18;

      wing.add(upperBone, tipBone, membrane);
      g.add(wing);
    });

    // 帶刺魔鬼長尾
    const tail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.85, 6), darkFleshMat);
    tail1.position.set(0, 0.95, -0.52);
    tail1.rotation.x = -1.15;
    const tail2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.75, 6), darkFleshMat);
    tail2.position.set(0, 0.75, -1.1);
    tail2.rotation.x = 1.05;
    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), obsidianMat);
    tailTip.position.set(0, 0.96, -1.42);
    tailTip.rotation.x = Math.PI / 3;

    // 壯碩雙臂與地獄三叉戟
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.95, 8), demonSkinMat);
    armL.position.set(-0.74, 1.56, 0.14);
    armL.rotation.z = 0.22;
    armL.rotation.x = -0.35;

    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.95, 8), demonSkinMat);
    armR.position.set(0.76, 1.58, 0.22);
    armR.rotation.z = -0.2;
    armR.rotation.x = -0.65;

    const trident = new THREE.Group();
    trident.position.set(0.86, 1.45, 0.52);
    trident.rotation.x = 0.3;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.55, 8), obsidianMat);
    shaft.position.y = 0.35;
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.08), obsidianMat);
    crossBar.position.y = 1.55;
    [-0.24, 0, 0.24].forEach((tx, idx) => {
      const prong = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, idx === 1 ? 0.55 : 0.42, 6),
        idx === 1 ? emberMat : obsidianMat
      );
      prong.position.set(tx, idx === 1 ? 1.84 : 1.76, 0);
      trident.add(prong);
    });
    trident.add(shaft, crossBar);

    const demonGlow = new THREE.PointLight(0xff331a, 1.9, 9);
    demonGlow.position.set(0, 1.9, 0.7);

    // 環繞黑鐵鎖鏈
    chainGroup = new THREE.Group();
    chainGroup.position.y = 1.55;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 6, 10), chainMat);
      link.position.set(Math.cos(a) * 1.28, Math.sin(i * 1.2) * 0.25, Math.sin(a) * 1.28);
      link.rotation.y = a;
      chainGroup.add(link);
    }

    g.add(
      pelvis,
      torso,
      pecL,
      pecR,
      coreEmber,
      head,
      jaw,
      tail1,
      tail2,
      tailTip,
      armL,
      armR,
      trident,
      demonGlow,
      chainGroup
    );
  }

  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 0.15),
    new THREE.MeshBasicMaterial({ color: 0x111111, side: THREE.DoubleSide })
  );
  const hpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(1.24, 0.1),
    new THREE.MeshBasicMaterial({
      color: type === "oxboss" ? 0xff3b3b : type === "bride" ? 0xff7b47 : 0x43f0b6,
      side: THREE.DoubleSide,
    })
  );
  hpFill.position.z = 0.01;
  const hpBar = new THREE.Group();
  hpBar.add(hpBg, hpFill);
  hpBar.position.y = type === "oxboss" ? 3.65 : type === "bride" ? 2.75 : 2.38;
  g.add(hpBar);

  return { group: g, hpBar, hpFill, chainGroup };
}

export function createDeadTree(x: number, z: number, scale: number): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x1e1916, roughness: 0.95 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.32, 3.2, 6), barkMat);
  trunk.position.y = 1.6;
  trunk.rotation.z = (Math.random() - 0.5) * 0.16;
  trunk.castShadow = true;
  g.add(trunk);

  for (let i = 0; i < 3; i++) {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.13, 1.8, 5), barkMat);
    branch.position.set(
      (Math.random() - 0.5) * 0.4,
      2.3 + i * 0.3,
      (Math.random() - 0.5) * 0.4
    );
    branch.rotation.z = (i % 2 === 0 ? 1 : -1) * (0.5 + Math.random() * 0.5);
    branch.rotation.x = (Math.random() - 0.5) * 0.6;
    branch.castShadow = true;
    g.add(branch);
  }

  if (Math.random() > 0.35) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x5effc9 })
    );
    orb.position.set(0.6, 2.7, 0.2);
    g.add(orb);
  }

  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  return g;
}

export function createTombstone(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3b4442, roughness: 0.9 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.55), stoneMat);
  base.position.y = 0.12;
  const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.15, 0.22), stoneMat);
  tablet.position.y = 0.72;
  tablet.rotation.z = (Math.random() - 0.5) * 0.15;
  tablet.castShadow = true;
  g.add(base, tablet);
  g.position.set(x, 0, z);
  g.rotation.y = (Math.random() - 0.5) * 0.6;
  return g;
}

export function createGhostGate(x: number, z: number): THREE.Group {
  const gate = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x221614, roughness: 0.9 });
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.32), woodMat);
  p1.position.set(-0.9, 1.6, 0);
  const p2 = p1.clone();
  p2.position.set(0.9, 1.6, 0);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.35, 0.9), woodMat);
  roof.position.set(0, 3.2, 0);
  const portal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 2.6),
    new THREE.MeshBasicMaterial({
      color: 0x164a3b,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    })
  );
  portal.position.set(0, 1.4, 0);
  const l1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xdffef5 })
  );
  l1.position.set(-0.9, 2.5, 0.4);
  const l2 = l1.clone();
  l2.position.set(0.9, 2.5, 0.4);
  const gateLight = new THREE.PointLight(0x38f2b7, 1.8, 9);
  gateLight.position.set(0, 2.2, 0.6);
  gate.add(p1, p2, roof, portal, l1, l2, gateLight);
  gate.position.set(x, 0, z);
  return gate;
}

export function createJudgeAltar(x: number, z: number, tex: ProceduralTextures): JudgeAltarVisual {
  // 仿照台灣城隍廟「陰司審判 / 城隍判官」神龕與神像
  const altar = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x222929, roughness: 0.68, metalness: 0.18 });
  const lacquerRedMat = new THREE.MeshStandardMaterial({ color: 0x6b0f12, roughness: 0.42 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6be43,
    emissive: 0x6b4d08,
    emissiveIntensity: 0.45,
    metalness: 0.88,
    roughness: 0.2,
  });

  // 八角廟宇供桌底座
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.1, 0.42, 8), stoneMat);
  base1.position.y = 0.21;
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.58, 0.42, 8), lacquerRedMat);
  base2.position.y = 0.62;
  const lotusRim = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.35, 0.12, 12), goldMat);
  lotusRim.position.y = 0.86;
  altar.add(base1, base2, lotusRim);

  // 台灣城隍廟雙紅龍柱與燕尾廟頂神龕
  [-1.18, 1.18].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.75, 10), lacquerRedMat);
    pillar.position.set(px, 2.1, -0.45);
    const ringTop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 12), goldMat);
    ringTop.rotation.x = Math.PI / 2;
    ringTop.position.set(px, 3.25, -0.45);
    altar.add(pillar, ringTop);

    // 懸掛大紅宮燈
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.34, 8),
      new THREE.MeshBasicMaterial({ color: 0xe02828 })
    );
    lantern.position.set(px * 1.05, 2.85, 0.22);
    altar.add(lantern);
  });

  // 神龕飛簷屋頂與「陰司審判」匾額
  const roofMain = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.28, 1.3), lacquerRedMat);
  roofMain.position.set(0, 3.55, -0.15);
  const roofTop = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.65, 4), goldMat);
  roofTop.rotation.y = Math.PI / 4;
  roofTop.position.set(0, 3.98, -0.15);

  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.56, 0.1),
    new THREE.MeshStandardMaterial({ map: tex.chenghuangPlaque, roughness: 0.38 })
  );
  plaque.position.set(0, 3.38, 0.52);
  altar.add(roofMain, roofTop, plaque);

  const altarRing = new THREE.Mesh(
    new THREE.RingGeometry(1.55, 1.82, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffd166,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );
  altarRing.rotation.x = -Math.PI / 2;
  altarRing.position.y = 0.45;
  altar.add(altarRing);

  // 判官神像本體（大紅蟒袍、玉帶、威嚴長鬚神像臉龐、烏紗金翅神冠）
  const judgeGroup = new THREE.Group();
  judgeGroup.position.y = 0.92;

  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.62, 1.48, 10), lacquerRedMat);
  robe.position.y = 0.74;
  const dragonMedallion = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12), goldMat);
  dragonMedallion.rotation.x = Math.PI / 2;
  dragonMedallion.position.set(0, 1.08, 0.35);
  const jadeBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.12, 10), goldMat);
  jadeBelt.position.y = 0.82;

  // 神像臉龐與威嚴長鬚
  const faceMat = new THREE.MeshStandardMaterial({ color: 0xe6cbb1, roughness: 0.55 });
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.42), faceMat);
  head.position.y = 1.68;

  const beardMat = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.85 });
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 6), beardMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, 1.32, 0.22);

  // 烏紗官帽 + 金色雙翅 + 正中金徽
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.28, 8), stoneMat);
  hat.position.y = 2.02;
  const hatCrown = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.08), goldMat);
  hatCrown.position.set(0, 2.02, 0.25);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.12), goldMat);
  wing.position.y = 1.98;

  // 右手高舉朱砂金頭判官筆
  const judgeBrush = new THREE.Group();
  judgeBrush.position.set(0.52, 1.25, 0.24);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.45, 8), goldMat);
  shaft.position.y = 0.48;
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.34, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe47a })
  );
  tip.position.y = 1.28;
  judgeBrush.add(shaft, tip);

  // 左手托舉翻開的《生死簿》
  const book = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.58, 0.1),
    new THREE.MeshStandardMaterial({
      map: tex.lifeDeathBook,
      emissive: 0x243b6b,
      emissiveIntensity: 0.45,
    })
  );
  book.position.set(-0.58, 1.26, 0.38);
  book.rotation.set(-0.45, 0.42, 0);

  judgeGroup.add(
    robe,
    dragonMedallion,
    jadeBelt,
    head,
    beard,
    hat,
    hatCrown,
    wing,
    judgeBrush,
    book
  );
  altar.add(judgeGroup);

  const altarLight = new THREE.PointLight(0xffcc55, 2.4, 14);
  altarLight.position.set(0, 3.1, 0.4);
  altar.add(altarLight);

  altar.position.set(x, 0, z);
  altar.rotation.y = -Math.PI * 0.75;

  return { altar, judgeGroup, judgeBrush, altarRing };
}
