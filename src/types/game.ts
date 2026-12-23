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

// --- Custom Combat Mechanics Types ---
export type MechanicsPresetId =
  | 'action_realtime'
  | 'press_turn_jrpg'
  | 'reactive_turn_based'
  | 'classic_turn_based'
  | 'custom';

export type CombatMode = 'realtime' | 'turn_based';
export type ResourceMode = 'energy' | 'mp' | 'ap';
export type ReactiveDefenseMode = 'none' | 'dodge_only' | 'parry_dodge';
export type PlayerExecutionProfile = 'average' | 'perfect' | 'casual';

export type CustomRuleTrigger =
  | 'always'
  | 'on_weakness'
  | 'on_crit'
  | 'on_parry'
  | 'on_stagger'
  | 'on_phase_2'
  | 'every_n_turns';

export type CustomRuleEffect =
  | 'bonus_dmg_pct'
  | 'dmg_reduction_pct'
  | 'heal_pct'
  | 'gain_resource'
  | 'stagger_add'
  | 'extra_turn'
  | 'self_hp_cost_pct'
  | 'boss_atk_down_pct';

export interface CustomMechanicRule {
  id: string;
  name: string;
  enabled: boolean;
  trigger: CustomRuleTrigger;
  triggerValue: number;
  effectType: CustomRuleEffect;
  effectValue: number;
  description: string;
}

export interface MechanicsConfig {
  presetId: MechanicsPresetId;
  combatMode: CombatMode;
  resourceMode: ResourceMode;
  resourceLabel: string;
  startingResourcePct: number;
  resourceGainPerTurn: number;
  baseTurnsPerRound: number;
  // Press Turn / 1 More (Persona, Metaphor)
  extraTurnOnWeakness: boolean;
  extraTurnOnCrit: boolean;
  resistTurnPenalty: boolean;
  maxBonusTurnsPerRound: number;
  batonPassEnabled: boolean;
  batonPassDamageStepPct: number;
  // Reactive QTE & Parry/Dodge (Expedition 33)
  qteEnabled: boolean;
  qteSuccessRatePct: number;
  qteBonusDamagePct: number;
  reactiveDefenseMode: ReactiveDefenseMode;
  parrySuccessRatePct: number;
  dodgeSuccessRatePct: number;
  parryDamageReductionPct: number;
  parryCounterMultiplierPct: number;
  parryResourceGain: number;
  // Break / Stagger & Finisher (All-Out / Synthesis)
  staggerEnabled: boolean;
  staggerGaugeMax: number;
  staggerPerHit: number;
  staggerWeaknessBonus: number;
  staggerDamageMultiplierPct: number;
  staggerSkipTurns: number;
  finisherEnabled: boolean;
  finisherName: string;
  finisherMultiplierPct: number;
  // Item usage rule inside turn-based
  itemConsumesTurn: boolean;
  // Custom user-defined mechanic modules
  customRules: CustomMechanicRule[];
}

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
  mechanicsConfig?: MechanicsConfig;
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
  | 'mechanics'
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

export const DEFAULT_MECHANICS_CONFIG: MechanicsConfig = {
  presetId: 'action_realtime',
  combatMode: 'realtime',
  resourceMode: 'energy',
  resourceLabel: 'Energi',
  startingResourcePct: 40,
  resourceGainPerTurn: 12,
  baseTurnsPerRound: 2,
  extraTurnOnWeakness: false,
  extraTurnOnCrit: false,
  resistTurnPenalty: false,
  maxBonusTurnsPerRound: 2,
  batonPassEnabled: false,
  batonPassDamageStepPct: 25,
  qteEnabled: false,
  qteSuccessRatePct: 75,
  qteBonusDamagePct: 25,
  reactiveDefenseMode: 'none',
  parrySuccessRatePct: 50,
  dodgeSuccessRatePct: 30,
  parryDamageReductionPct: 100,
  parryCounterMultiplierPct: 160,
  parryResourceGain: 15,
  staggerEnabled: false,
  staggerGaugeMax: 100,
  staggerPerHit: 18,
  staggerWeaknessBonus: 22,
  staggerDamageMultiplierPct: 150,
  staggerSkipTurns: 1,
  finisherEnabled: false,
  finisherName: 'Serangan Penutup',
  finisherMultiplierPct: 320,
  itemConsumesTurn: true,
  customRules: [],
};

export function clampNum(val: number, min: number, max: number, fallback = min): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

export function trimStr(val: string, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}
