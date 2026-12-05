export type TowerType = "paperboy" | "whitefox" | "wuchang" | "bagua";
export type EnemyType = "ghost" | "bride" | "oxboss";
export type TileType = "ground" | "path" | "start" | "end" | "prop";

export type TalentId =
  | "hardened_brass"
  | "ghost_sight"
  | "swift_talismans"
  | "ember_brazier"
  | "chenghuang_edict";

export type WeatherType = "clear" | "thick_mist" | "blood_moon";

export interface TalentNodeDef {
  id: TalentId;
  name: string;
  enName: string;
  tier: 1 | 2 | 3;
  maxRank: number;
  baseCost: number;
  costStep: number;
  requires?: TalentId[];
  summary: string;
  effectPerRank: string;
}

export interface WeatherDefinition {
  type: WeatherType;
  name: string;
  enName: string;
  effectText: string;
  duration: number;
}

export interface TowerDefinition {
  type: TowerType;
  name: string;
  hotkey: string;
  cost: number;
  range: number;
  cooldown: number;
  damage: number;
  role: string;
  desc: string;
  slow?: number;
  stun?: number;
  income?: number;
}

export interface WaveGroup {
  type: EnemyType;
  count: number;
  interval: number;
  hpMult: number;
}

export interface SelectedTowerInfo {
  id: string;
  type: TowerType;
  name: string;
  star: number;
  starTitle: string;
  damage: number;
  range: number;
  cooldown: number;
  income: number;
  mergeCount: number;
  refund: number;
}

export interface ToastItem {
  id: number;
  message: string;
  isAlert: boolean;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  soulfire: number;
  wave: number;
  maxWaves: number;
  endless: boolean;
  gameOver: boolean;
  victory: boolean;
  speedMult: 1 | 2;
  buildType: TowerType | null;
  ultCooldown: number;
  ultMaxCooldown: number;
  waveActive: boolean;
  wavePrepTimer: number;
  selectedTower: SelectedTowerInfo | null;
  talents: Record<TalentId, number>;
  weather: WeatherType;
  weatherRemaining: number;
  weatherDuration: number;
  nextWeatherIn: number;
}

export const GRID_SIZE = 14;
export const TILE_SIZE = 2.4;

export function gridToWorld(gx: number, gz: number): { x: number; z: number } {
  return {
    x: (gx - (GRID_SIZE - 1) / 2) * TILE_SIZE,
    z: (gz - (GRID_SIZE - 1) / 2) * TILE_SIZE,
  };
}

export const PATH_CORNERS: ReadonlyArray<[number, number]> = [
  [1, 1],
  [11, 1],
  [11, 5],
  [2, 5],
  [2, 9],
  [11, 9],
  [11, 12],
  [12, 12],
];

export const TOWER_CONFIG: Record<TowerType, TowerDefinition> = {
  paperboy: {
    type: "paperboy",
    name: "鎮魂紙紮童子",
    hotkey: "1",
    cost: 60,
    range: 7.4,
    cooldown: 0.62,
    damage: 19,
    role: "速射",
    desc: "速射黃色鎮魂符咒，克制單體鬼祟",
  },
  whitefox: {
    type: "whitefox",
    name: "白狐靈偶",
    hotkey: "2",
    cost: 80,
    range: 6.2,
    cooldown: 1.55,
    damage: 11,
    slow: 0.5,
    role: "控場",
    desc: "釋放迷魂妖霧圓環，緩速敵群 50%",
  },
  wuchang: {
    type: "wuchang",
    name: "七爺八爺神將",
    hotkey: "3",
    cost: 110,
    range: 5.4,
    cooldown: 2.05,
    damage: 48,
    stun: 0.85,
    role: "重擊",
    desc: "城隍七爺八爺鎖鏈震盪波，範圍重擊暈眩",
  },
  bagua: {
    type: "bagua",
    name: "八卦銅錢陣盤",
    hotkey: "4",
    cost: 95,
    range: 4.5,
    cooldown: 5.0,
    damage: 12,
    income: 28,
    role: "產能",
    desc: "每 5 秒噴發銅錢，自動增加魂火",
  },
};

export const TOWER_ORDER: TowerType[] = ["paperboy", "whitefox", "wuchang", "bagua"];

export const STAR_TITLES: Record<number, string> = {
  1: "★ 初階紙靈",
  2: "★★ 銀甲護法",
  3: "★★★ 金甲神將",
};

export const INITIAL_TALENTS: Record<TalentId, number> = {
  hardened_brass: 0,
  ghost_sight: 0,
  swift_talismans: 0,
  ember_brazier: 0,
  chenghuang_edict: 0,
};

export const TALENT_TREE: Record<TalentId, TalentNodeDef> = {
  hardened_brass: {
    id: "hardened_brass",
    name: "淬鍊銅甲",
    enName: "Hardened Brass",
    tier: 1,
    maxRank: 3,
    baseCost: 55,
    costStep: 35,
    summary: "強化所有傀儡法器材質，全面提升基礎攻擊力。",
    effectPerRank: "每級基礎傷害 +15%",
  },
  ghost_sight: {
    id: "ghost_sight",
    name: "幽冥鬼眼",
    enName: "Ghost Sight",
    tier: 1,
    maxRank: 3,
    baseCost: 50,
    costStep: 35,
    summary: "開光點睛以洞察陰霧，擴大所有傀儡感應射程。",
    effectPerRank: "每級射程 +12%",
  },
  swift_talismans: {
    id: "swift_talismans",
    name: "疾風符籙",
    enName: "Swift Talismans",
    tier: 2,
    maxRank: 3,
    baseCost: 85,
    costStep: 45,
    requires: ["hardened_brass"],
    summary: "縮短神將與童子施法間隔，加快攻速。",
    effectPerRank: "每級攻速冷卻 -10%",
  },
  ember_brazier: {
    id: "ember_brazier",
    name: "聚財陰爐",
    enName: "Ember Brazier",
    tier: 2,
    maxRank: 3,
    baseCost: 80,
    costStep: 45,
    requires: ["ghost_sight"],
    summary: "增幅超渡鬼祟與八卦陣盤產出的魂火數量。",
    effectPerRank: "每級魂火收益 +20%",
  },
  chenghuang_edict: {
    id: "chenghuang_edict",
    name: "城隍敕令",
    enName: "Chenghuang Edict",
    tier: 3,
    maxRank: 2,
    baseCost: 140,
    costStep: 80,
    requires: ["swift_talismans", "ember_brazier"],
    summary: "強化城隍判官【生死簿 · 陰司審判】威能並縮減冷卻。",
    effectPerRank: "每級大招傷害 +35% · 冷卻 -4s",
  },
};

export const WEATHER_CONFIG: Record<WeatherType, WeatherDefinition> = {
  clear: {
    type: "clear",
    name: "陰雲常夜",
    enName: "Clear Night",
    effectText: "天象平穩 · 無特殊減益",
    duration: 0,
  },
  thick_mist: {
    type: "thick_mist",
    name: "濃霧瀰漫",
    enName: "Thick Mist",
    effectText: "視線受阻 · 傀儡射程 -20%",
    duration: 16,
  },
  blood_moon: {
    type: "blood_moon",
    name: "血月當空",
    enName: "Blood Moon",
    effectText: "陰煞躁動 · 鬼怪移速 +30%",
    duration: 15,
  },
};

export const WAVES: ReadonlyArray<WaveGroup[]> = [
  [{ type: "ghost", count: 7, interval: 1.15, hpMult: 1.0 }],
  [{ type: "ghost", count: 11, interval: 0.95, hpMult: 1.15 }],
  [
    { type: "ghost", count: 8, interval: 0.9, hpMult: 1.25 },
    { type: "bride", count: 1, interval: 2.0, hpMult: 1.0 },
  ],
  [
    { type: "ghost", count: 14, interval: 0.78, hpMult: 1.45 },
    { type: "bride", count: 1, interval: 2.0, hpMult: 1.2 },
  ],
  [
    { type: "ghost", count: 10, interval: 0.8, hpMult: 1.6 },
    { type: "oxboss", count: 1, interval: 2.5, hpMult: 1.0 },
  ],
  [
    { type: "bride", count: 2, interval: 3.5, hpMult: 1.35 },
    { type: "ghost", count: 18, interval: 0.65, hpMult: 1.85 },
  ],
  [
    { type: "ghost", count: 16, interval: 0.62, hpMult: 2.1 },
    { type: "bride", count: 2, interval: 3.0, hpMult: 1.5 },
    { type: "oxboss", count: 1, interval: 4.0, hpMult: 1.35 },
  ],
  [
    { type: "ghost", count: 24, interval: 0.52, hpMult: 2.4 },
    { type: "bride", count: 3, interval: 2.8, hpMult: 1.7 },
  ],
  [
    { type: "oxboss", count: 2, interval: 5.5, hpMult: 1.6 },
    { type: "bride", count: 2, interval: 3.0, hpMult: 1.9 },
    { type: "ghost", count: 22, interval: 0.5, hpMult: 2.75 },
  ],
  [
    { type: "ghost", count: 25, interval: 0.45, hpMult: 3.2 },
    { type: "bride", count: 3, interval: 2.5, hpMult: 2.2 },
    { type: "oxboss", count: 2, interval: 4.5, hpMult: 2.1 },
  ],
];

export function getTalentUpgradeCost(def: TalentNodeDef, currentRank: number): number {
  return def.baseCost + currentRank * def.costStep;
}

export function isTalentUnlocked(
  def: TalentNodeDef,
  talents: Record<TalentId, number>
): boolean {
  if (!def.requires || def.requires.length === 0) return true;
  return def.requires.some((reqId) => talents[reqId] > 0);
}

export function computeTowerStats(
  type: TowerType,
  star: number,
  talents: Record<TalentId, number> = INITIAL_TALENTS,
  weather: WeatherType = "clear"
) {
  const base = TOWER_CONFIG[type];
  const dmgMult =
    (star === 1 ? 1 : star === 2 ? 1.6 : 2.85) * (1 + talents.hardened_brass * 0.15);
  const weatherRangeMult = weather === "thick_mist" ? 0.8 : 1.0;
  const rangeMult =
    (star === 1 ? 1 : star === 2 ? 1.6 : 1.85) *
    (1 + talents.ghost_sight * 0.12) *
    weatherRangeMult;
  const incomeMult =
    (star === 1 ? 1 : star === 2 ? 2.2 : 4.5) * (1 + talents.ember_brazier * 0.2);
  const speedReduction = Math.max(0.55, 1 - talents.swift_talismans * 0.1);

  return {
    damage: Math.round(base.damage * dmgMult),
    range: Number((base.range * rangeMult).toFixed(1)),
    cooldown: Number(((star === 3 ? base.cooldown * 0.85 : base.cooldown) * speedReduction).toFixed(2)),
    income: base.income ? Math.round(base.income * incomeMult) : 0,
  };
}
