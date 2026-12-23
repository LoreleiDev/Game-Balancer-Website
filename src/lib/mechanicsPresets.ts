import {
  CustomRuleEffect,
  CustomRuleTrigger,
  DEFAULT_MECHANICS_CONFIG,
  MechanicsConfig,
  MechanicsPresetId,
} from '../types/game';

export interface MechanicsPresetMeta {
  id: MechanicsPresetId;
  name: string;
  reference: string;
  description: string;
  config: MechanicsConfig;
}

export const MECHANICS_PRESETS: MechanicsPresetMeta[] = [
  {
    id: 'action_realtime',
    name: 'Action Real-Time',
    reference: 'ARPG / Cooldown & Energi',
    description: 'Pertarungan waktu nyata dengan cooldown skill, regenerasi energi per detik, dan pemakaian item langsung.',
    config: { ...DEFAULT_MECHANICS_CONFIG },
  },
  {
    id: 'press_turn_jrpg',
    name: 'Press Turn & 1 More',
    reference: 'Persona / Metaphor: ReFantazio',
    description:
      'Giliran berbasis ikon Press Turn. Menyerang kelemahan/crit memberi giliran tambahan (+1 More), memicu Baton Pass (+damage berantai), dan All-Out Attack / Synthesis saat musuh tumbang.',
    config: {
      ...DEFAULT_MECHANICS_CONFIG,
      presetId: 'press_turn_jrpg',
      combatMode: 'turn_based',
      resourceMode: 'mp',
      resourceLabel: 'SP / MP',
      startingResourcePct: 100,
      resourceGainPerTurn: 8,
      baseTurnsPerRound: 2,
      extraTurnOnWeakness: true,
      extraTurnOnCrit: true,
      resistTurnPenalty: true,
      maxBonusTurnsPerRound: 2,
      batonPassEnabled: true,
      batonPassDamageStepPct: 25,
      qteEnabled: false,
      reactiveDefenseMode: 'none',
      staggerEnabled: true,
      staggerGaugeMax: 100,
      staggerPerHit: 12,
      staggerWeaknessBonus: 42,
      staggerDamageMultiplierPct: 140,
      staggerSkipTurns: 1,
      finisherEnabled: true,
      finisherName: 'All-Out Attack',
      finisherMultiplierPct: 360,
      itemConsumesTurn: true,
      customRules: [
        {
          id: 'rule_synthesis',
          name: 'Bonus Synthesis',
          enabled: true,
          trigger: 'on_weakness',
          triggerValue: 1,
          effectType: 'bonus_dmg_pct',
          effectValue: 20,
          description: 'Tambahan damage saat mengeksploitasi kelemahan elemen berturut-turut.',
        },
      ],
    },
  },
  {
    id: 'reactive_turn_based',
    name: 'Reactive Turn-Based',
    reference: 'Clair Obscur: Expedition 33',
    description:
      'Turn-based dengan sistem AP, QTE timing serangan untuk bonus damage, serta Parry & Dodge aktif saat giliran boss yang memulihkan AP dan memicu Counterattack.',
    config: {
      ...DEFAULT_MECHANICS_CONFIG,
      presetId: 'reactive_turn_based',
      combatMode: 'turn_based',
      resourceMode: 'ap',
      resourceLabel: 'AP',
      startingResourcePct: 45,
      resourceGainPerTurn: 15,
      baseTurnsPerRound: 1,
      extraTurnOnWeakness: false,
      extraTurnOnCrit: false,
      resistTurnPenalty: false,
      batonPassEnabled: false,
      qteEnabled: true,
      qteSuccessRatePct: 80,
      qteBonusDamagePct: 30,
      reactiveDefenseMode: 'parry_dodge',
      parrySuccessRatePct: 55,
      dodgeSuccessRatePct: 30,
      parryDamageReductionPct: 100,
      parryCounterMultiplierPct: 190,
      parryResourceGain: 15,
      staggerEnabled: true,
      staggerGaugeMax: 100,
      staggerPerHit: 16,
      staggerWeaknessBonus: 20,
      staggerDamageMultiplierPct: 165,
      staggerSkipTurns: 1,
      finisherEnabled: true,
      finisherName: 'Gradient Attack',
      finisherMultiplierPct: 380,
      itemConsumesTurn: false,
      customRules: [
        {
          id: 'rule_mark',
          name: 'Weakspot Free Aim',
          enabled: true,
          trigger: 'on_parry',
          triggerValue: 1,
          effectType: 'stagger_add',
          effectValue: 18,
          description: 'Parry sukses menambah Break/Stagger gauge boss lebih cepat.',
        },
      ],
    },
  },
  {
    id: 'classic_turn_based',
    name: 'Turn-Based Klasik',
    reference: 'JRPG Tradisional (MP/SP)',
    description:
      'Pertarungan giliran terstruktur tanpa mekanik QTE atau Press Turn. Cocok untuk fokus balancing ekonomi MP, heal, dan pola fase boss.',
    config: {
      ...DEFAULT_MECHANICS_CONFIG,
      presetId: 'classic_turn_based',
      combatMode: 'turn_based',
      resourceMode: 'mp',
      resourceLabel: 'MP',
      startingResourcePct: 100,
      resourceGainPerTurn: 6,
      baseTurnsPerRound: 1,
      itemConsumesTurn: true,
      customRules: [],
    },
  },
  {
    id: 'custom',
    name: 'Kustom Penuh',
    reference: 'Atur Sendiri dari Nol',
    description:
      'Kombinasikan bebas mode giliran, resource, Parry/Dodge, QTE, Press Turn, Stagger, serta modul aturan kustom sesuai desain game Anda.',
    config: {
      ...DEFAULT_MECHANICS_CONFIG,
      presetId: 'custom',
    },
  },
];

export function normalizeMechanicsConfig(raw?: Partial<MechanicsConfig> | null): MechanicsConfig {
  if (!raw) return { ...DEFAULT_MECHANICS_CONFIG };
  return {
    ...DEFAULT_MECHANICS_CONFIG,
    ...raw,
    customRules: Array.isArray(raw.customRules) ? raw.customRules : [],
  };
}

export const CUSTOM_TRIGGER_LABELS: Record<CustomRuleTrigger, string> = {
  always: 'Selalu Aktif',
  on_weakness: 'Saat Kena Kelemahan',
  on_crit: 'Saat Critical Hit',
  on_parry: 'Saat Parry Sukses',
  on_stagger: 'Saat Boss Break / Stagger',
  on_phase_2: 'Saat Boss Fase 2',
  every_n_turns: 'Setiap N Giliran',
};

export const CUSTOM_EFFECT_LABELS: Record<CustomRuleEffect, string> = {
  bonus_dmg_pct: 'Bonus Damage (%)',
  dmg_reduction_pct: 'Pengurangan Damage Masuk (%)',
  heal_pct: 'Heal (% Max HP)',
  gain_resource: 'Tambah Resource (AP/MP/Energi)',
  stagger_add: 'Tambah Stagger Gauge',
  extra_turn: 'Tambah Giliran Ekstra',
  self_hp_cost_pct: 'Biaya HP Sendiri (%)',
  boss_atk_down_pct: 'Turunkan ATK Boss (%)',
};

export function getMechanicsSummaryLabel(cfg?: MechanicsConfig): string {
  const m = normalizeMechanicsConfig(cfg);
  if (m.combatMode === 'realtime') return 'Action Real-Time';
  const tags: string[] = ['Turn-Based'];
  if (m.extraTurnOnWeakness) tags.push('Press Turn');
  if (m.reactiveDefenseMode === 'parry_dodge') tags.push('Parry/Dodge');
  if (m.qteEnabled) tags.push('QTE');
  if (m.staggerEnabled && !m.extraTurnOnWeakness && m.reactiveDefenseMode !== 'parry_dodge') {
    tags.push('Break');
  }
  return tags.join(' · ');
}
