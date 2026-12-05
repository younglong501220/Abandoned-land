import * as THREE from "three";

export interface ProceduralTextures {
  bluestone: THREE.CanvasTexture;
  graveSoil: THREE.CanvasTexture;
  jossPaper: THREE.CanvasTexture;
  wispGlow: THREE.CanvasTexture;
  taijiHalo: THREE.CanvasTexture;
  baguaFace: THREE.CanvasTexture;
  xiLantern: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  qingRankBadge: THREE.CanvasTexture;
  zombieTalisman: THREE.CanvasTexture;
  zombieFace: THREE.CanvasTexture;
  qiyehHat: THREE.CanvasTexture;
  bayehPlaque: THREE.CanvasTexture;
  chenghuangPlaque: THREE.CanvasTexture;
  lifeDeathBook: THREE.CanvasTexture;
  ghostFace: THREE.CanvasTexture;
  demonFace: THREE.CanvasTexture;
  demonWingMembrane: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvasTexture(
  size: number,
  maxAnisotropy: number,
  drawFn: (ctx: CanvasRenderingContext2D, s: number) => void
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    drawFn(ctx, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const bluestone = makeCanvasTexture(128, maxAnisotropy, (ctx, s) => {
    ctx.fillStyle = "#1c2627";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#0b1111";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, s - 8, s - 8);
    ctx.strokeRect(4, s / 2, s - 8, 2);
    ctx.strokeRect(s / 2, 4, 2, s / 2 - 4);
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? "rgba(65,120,105,0.16)" : "rgba(0,0,0,0.22)";
      ctx.fillRect(Math.random() * s, Math.random() * s, 6, 4);
    }
  });

  const graveSoil = makeCanvasTexture(128, maxAnisotropy, (ctx, s) => {
    ctx.fillStyle = "#0e1514";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = Math.random() > 0.4 ? "rgba(25,45,38,0.25)" : "rgba(5,8,8,0.4)";
      ctx.fillRect(Math.random() * s, Math.random() * s, 4, 4);
    }
  });

  const jossPaper = makeCanvasTexture(64, maxAnisotropy, (ctx, s) => {
    ctx.fillStyle = "#d9d4c2";
    ctx.fillRect(10, 6, s - 20, s - 12);
    ctx.strokeStyle = "#a39c87";
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 10, s - 28, s - 20);
    ctx.fillStyle = "#8a826f";
    ctx.fillRect(24, 22, 16, 16);
  });

  const wispGlow = makeCanvasTexture(64, maxAnisotropy, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
    g.addColorStop(0, "rgba(180, 255, 225, 1)");
    g.addColorStop(0.35, "rgba(67, 240, 182, 0.75)");
    g.addColorStop(1, "rgba(10, 40, 32, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  const taijiHalo = makeCanvasTexture(256, maxAnisotropy, (ctx, s) => {
    const cx = s / 2;
    const cy = s / 2;
    const r = s * 0.44;
    const g = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, s * 0.5);
    g.addColorStop(0, "rgba(255, 215, 70, 0.15)");
    g.addColorStop(0.7, "rgba(255, 200, 40, 0.55)");
    g.addColorStop(1, "rgba(255, 180, 0, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);

    ctx.strokeStyle = "#ffe375";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * r * 0.89, cy + Math.sin(a) * r * 0.89);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = "#ffe680";
      ctx.fillRect(-10, -3, 20, 3);
      ctx.fillRect(-10, 2, 8, 3);
      ctx.fillRect(2, 2, 8, 3);
      ctx.restore();
    }

    ctx.strokeStyle = "#fff1a8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.32, r * 0.32, -Math.PI / 2, Math.PI / 2);
    ctx.arc(cx, cy + r * 0.32, r * 0.32, -Math.PI / 2, Math.PI / 2, true);
    ctx.stroke();
  });

  const baguaFace = makeCanvasTexture(128, maxAnisotropy, (ctx, s) => {
    const cx = s / 2;
    const cy = s / 2;
    ctx.fillStyle = "#2b2007";
    ctx.beginPath();
    ctx.arc(cx, cy, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffd24d";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = "#ffe580";
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#181307";
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  const xiLantern = makeCanvasTexture(64, maxAnisotropy, (ctx, s) => {
    ctx.fillStyle = "#c41212";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, s - 4, s - 4);
    ctx.fillStyle = "#ffd966";
    ctx.font = "bold 38px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("囍", s / 2, s / 2 + 2);
  });

  const contactShadow = makeCanvasTexture(64, maxAnisotropy, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
    g.addColorStop(0, "rgba(0, 0, 0, 0.55)");
    g.addColorStop(0.6, "rgba(0, 0, 0, 0.22)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  // 清朝朝服胸前「補子」紋飾
  const qingRankBadge = makeCanvasTexture(128, maxAnisotropy, (ctx, s) => {
    ctx.fillStyle = "#12172b";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#d9a938";
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, s - 16, s - 16);
    ctx.strokeStyle = "#a32929";
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, s - 36, s - 36);
    // 金絲海水江崖與仙鶴意象
    ctx.fillStyle = "#f2cf66";
    ctx.beginPath();
    ctx.arc(s / 2, s * 0.42, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d63838";
    ctx.beginPath();
    ctx.arc(s / 2, s * 0.42, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#e6c35c";
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(22, 84 + i * 10);
      ctx.quadraticCurveTo(s / 2, 74 + i * 10, s - 22, 84 + i * 10);
      ctx.stroke();
    }
  });

  // 道家黃色鎮屍符咒
  const zombieTalisman = makeCanvasTexture(128, maxAnisotropy, (ctx, s) => {
    ctx.fillStyle = "#f2c94c";
    ctx.fillRect(24, 6, s - 48, s - 12);
    ctx.strokeStyle = "#b8251e";
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 12, s - 60, s - 24);
    ctx.fillStyle = "#b8251e";
    ctx.font = "bold 24px serif";
    ctx.textAlign = "center";
    ctx.fillText("敕", s / 2, 40);
    ctx.fillText("令", s / 2, 68);
    ctx.fillText("鎮", s / 2, 98);
  });

  // 殭屍臉龐貼圖：屍灰青皮、烏黑眼窩、血紅豎瞳、紫黑雙唇與尖銳白獠牙
  const zombieFace = makeCanvasTexture(128, maxAnisotropy, (ctx, s) => {
    ctx.fillStyle = "#7e8f7b";
    ctx.fillRect(0, 0, s, s);
    // 屍斑陰影
    ctx.fillStyle = "rgba(32, 46, 38, 0.35)";
    ctx.fillRect(0, 0, s, 26);
    ctx.fillRect(10, 80, 20, 26);
    ctx.fillRect(s - 30, 78, 20, 28);

    // 烏黑眼窩
    ctx.fillStyle = "#18211d";
    ctx.beginPath();
    ctx.ellipse(38, 52, 16, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(90, 52, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // 幽綠帶紅鬼眼
    ctx.fillStyle = "#a3ffcf";
    ctx.beginPath();
    ctx.arc(38, 52, 6, 0, Math.PI * 2);
    ctx.arc(90, 52, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d92626";
    ctx.beginPath();
    ctx.arc(38, 52, 2.5, 0, Math.PI * 2);
    ctx.arc(90, 52, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // 紫黑嘴裂與兩顆尖銳白獠牙
    ctx.fillStyle = "#261421";
    ctx.fillRect(34, 88, 60, 18);
    ctx.fillStyle = "#f8f7f2";
    // 左上/下獠牙
    ctx.beginPath();
    ctx.moveTo(40, 88);
    ctx.lineTo(48, 108);
    ctx.lineTo(54, 88);
    ctx.fill();
    // 右上/下獠牙
    ctx.beginPath();
    ctx.moveTo(74, 88);
    ctx.lineTo(80, 108);
    ctx.lineTo(88, 88);
    ctx.fill();
  });

  // 台灣城隍廟 七爺高帽「一見大吉」
  const qiyehHat = makeCanvasTexture(128, maxAnisotropy, (ctx, s) => {
    ctx.fillStyle = "#f2efe6";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#b82525";
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 6, s - 20, s - 12);
    ctx.fillStyle = "#1b1d1c";
    ctx.font = "bold 24px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const chars = ["一", "見", "大", "吉"];
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, s / 2, 26 + idx * 25);
    });
  });

  // 台灣城隍廟 八爺令牌「善惡分明」
  const bayehPlaque = makeCanvasTexture(128, maxAnisotropy, (ctx, s) => {
    ctx.fillStyle = "#2b1912";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#e0b648";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, s - 16, s - 16);
    ctx.fillStyle = "#ffdf78";
    ctx.font = "bold 24px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const chars = ["善", "惡", "分", "明"];
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, s / 2, 26 + idx * 25);
    });
  });

  // 台灣城隍廟 判官神龕匾額「陰司審判」
  const chenghuangPlaque = makeCanvasTexture(256, maxAnisotropy, (ctx, s) => {
    ctx.fillStyle = "#5c0b0b";
    ctx.fillRect(0, 64, s, 128);
    ctx.strokeStyle = "#ffd24d";
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 72, s - 20, 112);
    ctx.fillStyle = "#ffe375";
    ctx.font = "bold 44px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("陰司審判", s / 2, s / 2);
  });

  // 生死簿書頁貼圖
  const lifeDeathBook = makeCanvasTexture(128, maxAnisotropy, (ctx, s) => {
    ctx.fillStyle = "#1a2540";
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = "#e6dcc3";
    ctx.fillRect(14, 14, s / 2 - 18, s - 28);
    ctx.fillRect(s / 2 + 4, 14, s / 2 - 18, s - 28);
    ctx.fillStyle = "#a82424";
    ctx.fillRect(24, 24, 8, 72);
    ctx.fillRect(40, 24, 6, 54);
    ctx.fillRect(s / 2 + 16, 24, 8, 66);
    ctx.fillRect(s / 2 + 32, 24, 6, 48);
  });

  // 抬轎幽鬼：蒼白陰森鬼臉（深陷眼窩、微光鬼瞳、哀嚎張口）
  const ghostFace = makeCanvasTexture(128, maxAnisotropy, (ctx, s) => {
    ctx.fillStyle = "#8fa39e";
    ctx.fillRect(0, 0, s, s);
    // 顴骨與額頭陰影
    ctx.fillStyle = "rgba(18, 28, 28, 0.45)";
    ctx.fillRect(0, 0, s, 28);
    ctx.beginPath();
    ctx.ellipse(26, 74, 14, 24, 0.2, 0, Math.PI * 2);
    ctx.ellipse(s - 26, 74, 14, 24, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // 深邃烏黑眼窩
    ctx.fillStyle = "#0e1414";
    ctx.beginPath();
    ctx.ellipse(40, 52, 16, 15, 0.1, 0, Math.PI * 2);
    ctx.ellipse(88, 52, 16, 15, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // 幽冷鬼瞳
    ctx.fillStyle = "#a8ffdf";
    ctx.beginPath();
    ctx.arc(40, 52, 4.5, 0, Math.PI * 2);
    ctx.arc(88, 52, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // 陰森張口與細裂紋
    ctx.fillStyle = "#121617";
    ctx.beginPath();
    ctx.ellipse(s / 2, 96, 18, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(25, 38, 36, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, 68);
    ctx.lineTo(44, 88);
    ctx.moveTo(88, 68);
    ctx.lineTo(84, 88);
    ctx.stroke();
  });

  // 地獄魔鬼：暗紅焦黑魔臉（熾熱豎瞳、猙獰眉骨、血盆獠牙）
  const demonFace = makeCanvasTexture(128, maxAnisotropy, (ctx, s) => {
    ctx.fillStyle = "#4d1215";
    ctx.fillRect(0, 0, s, s);
    // 焦黑皮膚紋理與裂縫
    ctx.fillStyle = "rgba(18, 5, 7, 0.45)";
    ctx.fillRect(0, 0, s, 26);
    ctx.fillRect(0, 96, s, 32);

    // 怒目眉骨陰影
    ctx.fillStyle = "#220709";
    ctx.beginPath();
    ctx.moveTo(16, 36);
    ctx.lineTo(56, 52);
    ctx.lineTo(52, 64);
    ctx.lineTo(18, 56);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s - 16, 36);
    ctx.lineTo(s - 56, 52);
    ctx.lineTo(s - 52, 64);
    ctx.lineTo(s - 18, 56);
    ctx.fill();

    // 熾熱熔岩魔眼
    ctx.fillStyle = "#ff4500";
    ctx.beginPath();
    ctx.ellipse(38, 52, 13, 8, 0.25, 0, Math.PI * 2);
    ctx.ellipse(90, 52, 13, 8, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe066";
    ctx.beginPath();
    ctx.ellipse(38, 52, 4, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(90, 52, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // 血盆大口與交錯利齒
    ctx.fillStyle = "#160305";
    ctx.fillRect(24, 86, 80, 24);
    ctx.fillStyle = "#f0e6d2";
    for (let x = 28; x <= 92; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, 86);
      ctx.lineTo(x + 4, 100);
      ctx.lineTo(x + 8, 86);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 2, 110);
      ctx.lineTo(x + 6, 98);
      ctx.lineTo(x + 10, 110);
      ctx.fill();
    }
  });

  // 惡魔蝠翼暗紅脈絡翼膜
  const demonWingMembrane = makeCanvasTexture(128, maxAnisotropy, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, "#1d070a");
    g.addColorStop(0.6, "#450d14");
    g.addColorStop(1, "#2a070c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#7a1a24";
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.quadraticCurveTo(s * 0.45, 25 + i * 22, s, 18 + i * 24);
      ctx.stroke();
    }
  });

  return {
    bluestone,
    graveSoil,
    jossPaper,
    wispGlow,
    taijiHalo,
    baguaFace,
    xiLantern,
    contactShadow,
    qingRankBadge,
    zombieTalisman,
    zombieFace,
    qiyehHat,
    bayehPlaque,
    chenghuangPlaque,
    lifeDeathBook,
    ghostFace,
    demonFace,
    demonWingMembrane,
    dispose: () => {
      bluestone.dispose();
      graveSoil.dispose();
      jossPaper.dispose();
      wispGlow.dispose();
      taijiHalo.dispose();
      baguaFace.dispose();
      xiLantern.dispose();
      contactShadow.dispose();
      qingRankBadge.dispose();
      zombieTalisman.dispose();
      zombieFace.dispose();
      qiyehHat.dispose();
      bayehPlaque.dispose();
      chenghuangPlaque.dispose();
      lifeDeathBook.dispose();
      ghostFace.dispose();
      demonFace.dispose();
      demonWingMembrane.dispose();
    },
  };
}
