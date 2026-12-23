export type GameGenre =
  | 'Action RPG'
  | 'Turn-Based RPG'
  | 'MOBA / Arena'
  | 'Roguelike'
  | 'Souls-like'
  | 'Strategy / Idle'
  | 'Lainnya';

export const GAME_GENRES: GameGenre[] = [
  'Action RPG',
  'Turn-Based RPG',
  'MOBA / Arena',
  'Roguelike',
  'Souls-like',
  'Strategy / Idle',
  'Lainnya',
];

export type ItemCategory =
  | 'Heal'
  | 'Mana / Energi'
  | 'Buff Stat'
  | 'Shield'
  | 'Serangan / Bomb'
  | 'Debuff'
  | 'Revive'
  | 'Lainnya';

export const ITEM_CATEGORIES: ItemCategory[] = [
  'Heal',
  'Mana / Energi',
  'Buff Stat',
  'Shield',
  'Serangan / Bomb',
  'Debuff',
  'Revive',
  'Lainnya',
];

export type EffectStat =
  | 'HP'
  | 'HP%'
  | 'ATK%'
  | 'DEF%'
  | 'SPD%'
  | 'Crit Rate%'
  | 'Crit DMG%'
  | 'Energy'
  | 'Shield'
  | 'Flat DMG'
  | 'Boss DEF Down%'
  | 'Lainnya';

export const EFFECT_STATS: EffectStat[] = [
  'HP',
  'HP%',
  'ATK%',
  'DEF%',
  'SPD%',
  'Crit Rate%',
  'Crit DMG%',
  'Energy',
  'Shield',
  'Flat DMG',
  'Boss DEF Down%',
  'Lainnya',
];

export type BossTier = 'Mini Boss' | 'Main Boss' | 'Raid Boss' | 'Secret Boss';

export const BOSS_TIERS: BossTier[] = ['Mini Boss', 'Main Boss', 'Raid Boss', 'Secret Boss'];

export type ElementType =
  | 'Fisik'
  | 'Api'
  | 'Air'
  | 'Petir'
  | 'Angin'
  | 'Cahaya'
  | 'Gelap'
  | 'Netral';

export const ELEMENT_TYPES: ElementType[] = [
  'Fisik',
  'Api',
  'Air',
  'Petir',
  'Angin',
  'Cahaya',
  'Gelap',
  'Netral',
];

export type WeaknessType =
  | 'Tidak Ada'
  | 'Fisik'
  | 'Api'
  | 'Air'
  | 'Petir'
  | 'Angin'
  | 'Cahaya'
  | 'Gelap';

export const WEAKNESS_TYPES: WeaknessType[] = [
  'Tidak Ada',
  'Fisik',
  'Api',
  'Air',
  'Petir',
  'Angin',
  'Cahaya',
  'Gelap',
];

export type AbilityType =
  | 'Serangan Dasar'
  | 'Skill'
  | 'Ultimate'
  | 'Pasif'
  | 'Mekanik Lain';

export const ABILITY_TYPES: AbilityType[] = [
  'Serangan Dasar',
  'Skill',
  'Ultimate',
  'Pasif',
  'Mekanik Lain',
];

export type MitigationModel = 'percentage' | 'flat_subtract' | 'hybrid' | 'custom';
export type CritFormulaMode = 'expected' | 'always' | 'never';
export type SimOutcome = 'Menang' | 'Kalah' | 'Timeout';

export interface PlayerConfig {
  level: number;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  baseEnergy: number;
  energyRegen: number;
  critRate: number;
  critDamage: number;
  hpPerLevel: number;
  atkPerLevel: number;
  defPerLevel: number;
  maxItemSlots: number;
}

export interface FormulaConfig {
  mitigationModel: MitigationModel;
  defenseConstantK: number;
  minDamagePercent: number;
  critFormulaMode: CritFormulaMode;
  elementalWeaknessBonus: number;
  elementalResistPenalty: number;
  customDamageFormula: string;
  customHealFormula: string;
  itemDiminishingReturn: number;
  targetTtkMinSec: number;
  targetTtkMaxSec: number;
  targetPlayerSurvivalMinSec: number;
  notes: string;
}

export interface GameProject {
  id: string;
  ownerId: string;
  name: string;
  genre: GameGenre;
  description: string;
  playerConfig: PlayerConfig;
  formulaConfig: FormulaConfig;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BattleItem {
  id: string;
  ownerId: string;
  name: string;
  category: ItemCategory;
  effectStat: EffectStat;
  effectValue: number;
  durationSec: number;
  cooldownSec: number;
  maxPerBattle: number;
  cost: number;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BossProfile {
  id: string;
  ownerId: string;
  name: string;
  tier: BossTier;
  level: number;
  maxHp: number;
  atk: number;
  def: number;
  element: ElementType;
  weakness: WeaknessType;
  attackIntervalSec: number;
  enrageTimeSec: number;
  enrageAtkMultiplier: number;
  phaseCount: number;
  phase2ThresholdPct: number;
  phase2AtkMultiplier: number;
  phase2DefMultiplier: number;
  armorShield: number;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlayerAbility {
  id: string;
  ownerId: string;
  name: string;
  type: AbilityType;
  element: ElementType;
  damageMultiplierPct: number;
  flatDamage: number;
  hitCount: number;
  cooldownSec: number;
  castTimeSec: number;
  energyCost: number;
  energyGain: number;
  healPct: number;
  shieldPct: number;
  buffAtkPct: number;
  buffDefPct: number;
  buffDurationSec: number;
  canCrit: boolean;
  ignoreDefPct: number;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SimulationSnapshot {
  id: string;
  ownerId: string;
  bossId: string;
  bossName: string;
  outcome: SimOutcome;
  durationSec: number;
  playerHpLeftPct: number;
  bossHpLeftPct: number;
  totalPlayerDps: number;
  totalBossDps: number;
  itemsUsedCount: number;
  formulaModel: string;
  summary: string;
  createdAt?: unknown;
}

export interface ItemRule {
  itemId: string;
  enabled: boolean;
  trigger: 'hp_below_pct' | 'energy_below_pct' | 'boss_phase_2' | 'battle_start' | 'interval_sec';
  threshold: number;
}

export type ActiveSection =
  | 'overview'
  | 'abilities'
  | 'items'
  | 'bosses'
  | 'formulas'
  | 'simulator';

export const DEFAULT_PLAYER_CONFIG: PlayerConfig = {
  level: 20,
  baseHp: 2200,
  baseAtk: 180,
  baseDef: 90,
  baseSpd: 100,
  baseEnergy: 100,
  energyRegen: 6,
  critRate: 25,
  critDamage: 165,
  hpPerLevel: 120,
  atkPerLevel: 14,
  defPerLevel: 8,
  maxItemSlots: 4,
};

export const DEFAULT_FORMULA_CONFIG: FormulaConfig = {
  mitigationModel: 'percentage',
  defenseConstantK: 250,
  minDamagePercent: 10,
  critFormulaMode: 'expected',
  elementalWeaknessBonus: 30,
  elementalResistPenalty: 20,
  customDamageFormula: 'max(1, (ATK * (MULT / 100) + FLAT) * (K / (DEF + K)) * CRIT * ELEM)',
  customHealFormula: 'ATK * 1.4 + HP * 0.12',
  itemDiminishingReturn: 10,
  targetTtkMinSec: 45,
  targetTtkMaxSec: 120,
  targetPlayerSurvivalMinSec: 30,
  notes: 'Mitigasi persentase agar DEF tetap berguna tanpa membuat damage menjadi 0 di endgame.',
};

export function clampNum(val: number, min: number, max: number, fallback = min): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

export function trimStr(val: string, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}
