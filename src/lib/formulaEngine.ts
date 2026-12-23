import {
  BattleItem,
  BossProfile,
  CombatMode,
  CustomMechanicRule,
  DEFAULT_MECHANICS_CONFIG,
  FormulaConfig,
  ItemRule,
  MechanicsConfig,
  PlayerAbility,
  PlayerConfig,
  PlayerExecutionProfile,
  SimOutcome,
} from '../types/game';

/**
 * Safe recursive-descent math expression evaluator (no eval / new Function).
 * Supports + - * / ^ ( ), numbers, variables, and functions: min, max, abs, floor, ceil, round, sqrt, pow.
 */
type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        numStr += expr[i++];
      }
      const value = parseFloat(numStr);
      if (Number.isNaN(value)) throw new Error(`Angka tidak valid: ${numStr}`);
      tokens.push({ type: 'num', value });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) {
        ident += expr[i++];
      }
      tokens.push({ type: 'ident', value: ident });
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    throw new Error(`Karakter tidak dikenali dalam rumus: "${ch}"`);
  }
  return tokens;
}

export function evaluateFormula(
  expr: string,
  variables: Record<string, number>
): { value: number; error: string | null } {
  try {
    const tokens = tokenize(expr);
    if (tokens.length === 0) return { value: 0, error: 'Rumus kosong' };
    let pos = 0;

    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    const parseExpr = (): number => {
      let left = parseTerm();
      while (peek()?.type === 'op' && ((peek() as { value: string }).value === '+' || (peek() as { value: string }).value === '-')) {
        const op = (consume() as { value: string }).value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseTerm = (): number => {
      let left = parsePower();
      while (peek()?.type === 'op' && ((peek() as { value: string }).value === '*' || (peek() as { value: string }).value === '/')) {
        const op = (consume() as { value: string }).value;
        const right = parsePower();
        if (op === '/') {
          left = right === 0 ? 0 : left / right;
        } else {
          left = left * right;
        }
      }
      return left;
    };

    const parsePower = (): number => {
      let base = parseUnary();
      if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
        consume();
        const exp = parsePower();
        base = Math.pow(base, exp);
      }
      return base;
    };

    const parseUnary = (): number => {
      if (peek()?.type === 'op' && (peek() as { value: string }).value === '-') {
        consume();
        return -parseUnary();
      }
      if (peek()?.type === 'op' && (peek() as { value: string }).value === '+') {
        consume();
        return parseUnary();
      }
      return parsePrimary();
    };

    const parsePrimary = (): number => {
      const tok = peek();
      if (!tok) throw new Error('Rumus tidak lengkap');
      if (tok.type === 'num') {
        consume();
        return tok.value;
      }
      if (tok.type === 'lparen') {
        consume();
        const val = parseExpr();
        if (peek()?.type !== 'rparen') throw new Error('Kurung tutup ")" tidak ditemukan');
        consume();
        return val;
      }
      if (tok.type === 'ident') {
        consume();
        const name = tok.value;
        if (peek()?.type === 'lparen') {
          consume();
          const args: number[] = [];
          if (peek()?.type !== 'rparen') {
            args.push(parseExpr());
            while (peek()?.type === 'comma') {
              consume();
              args.push(parseExpr());
            }
          }
          if (peek()?.type !== 'rparen') throw new Error(`Kurung tutup pada ${name}() tidak ditemukan`);
          consume();
          const fn = name.toLowerCase();
          if (fn === 'min') return Math.min(...args);
          if (fn === 'max') return Math.max(...args);
          if (fn === 'abs') return Math.abs(args[0] ?? 0);
          if (fn === 'floor') return Math.floor(args[0] ?? 0);
          if (fn === 'ceil') return Math.ceil(args[0] ?? 0);
          if (fn === 'round') return Math.round(args[0] ?? 0);
          if (fn === 'sqrt') return Math.sqrt(Math.max(0, args[0] ?? 0));
          if (fn === 'pow') return Math.pow(args[0] ?? 0, args[1] ?? 1);
          throw new Error(`Fungsi tidak dikenal: ${name}`);
        }
        const upper = name.toUpperCase();
        if (upper in variables) return variables[upper];
        if (name in variables) return variables[name];
        throw new Error(`Variabel tidak dikenal: ${name}`);
      }
      throw new Error('Sintaks rumus tidak valid');
    };

    const result = parseExpr();
    if (pos < tokens.length) throw new Error('Ada sisa karakter yang tidak valid');
    if (!Number.isFinite(result)) return { value: 0, error: 'Hasil bukan angka valid' };
    return { value: Math.max(0, result), error: null };
  } catch (err) {
    return { value: 0, error: err instanceof Error ? err.message : 'Rumus error' };
  }
}

export interface ComputedPlayerStats {
  level: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  maxEnergy: number;
  energyRegen: number;
  critRate: number;
  critDamage: number;
}

export function computePlayerStats(cfg: PlayerConfig, levelOverride?: number): ComputedPlayerStats {
  const lvl = Math.max(1, levelOverride ?? cfg.level);
  const delta = lvl - 1;
  return {
    level: lvl,
    maxHp: Math.round(cfg.baseHp + cfg.hpPerLevel * delta),
    atk: Math.round(cfg.baseAtk + cfg.atkPerLevel * delta),
    def: Math.round(cfg.baseDef + cfg.defPerLevel * delta),
    spd: cfg.baseSpd,
    maxEnergy: cfg.baseEnergy,
    energyRegen: cfg.energyRegen,
    critRate: cfg.critRate,
    critDamage: cfg.critDamage,
  };
}

export function getCritMultiplier(
  formula: FormulaConfig,
  critRatePct: number,
  critDamagePct: number,
  canCrit: boolean
): number {
  if (!canCrit || formula.critFormulaMode === 'never') return 1;
  const cd = critDamagePct / 100;
  if (formula.critFormulaMode === 'always') return cd;
  const cr = Math.min(1, Math.max(0, critRatePct / 100));
  return 1 + cr * (cd - 1);
}

export function getElementalMultiplier(
  attackElement: string,
  targetElement: string,
  targetWeakness: string,
  formula: FormulaConfig
): number {
  if (targetWeakness && targetWeakness !== 'Tidak Ada' && attackElement === targetWeakness) {
    return 1 + formula.elementalWeaknessBonus / 100;
  }
  if (attackElement === targetElement && attackElement !== 'Netral' && attackElement !== 'Fisik') {
    return Math.max(0.05, 1 - formula.elementalResistPenalty / 100);
  }
  return 1;
}

export function computeDamage(params: {
  atk: number;
  def: number;
  multPct: number;
  flatDmg?: number;
  hitCount?: number;
  ignoreDefPct?: number;
  level?: number;
  hp?: number;
  critRatePct?: number;
  critDamagePct?: number;
  canCrit?: boolean;
  attackElement?: string;
  targetElement?: string;
  targetWeakness?: string;
  formula: FormulaConfig;
}): number {
  const {
    atk,
    def,
    multPct,
    flatDmg = 0,
    hitCount = 1,
    ignoreDefPct = 0,
    level = 1,
    hp = 1000,
    critRatePct = 0,
    critDamagePct = 150,
    canCrit = true,
    attackElement = 'Fisik',
    targetElement = 'Netral',
    targetWeakness = 'Tidak Ada',
    formula,
  } = params;

  const effectiveDef = Math.max(0, def * (1 - Math.min(100, Math.max(0, ignoreDefPct)) / 100));
  const rawBase = atk * (multPct / 100) + flatDmg;
  const minFloor = rawBase * (formula.minDamagePercent / 100);
  const critMult = getCritMultiplier(formula, critRatePct, critDamagePct, canCrit);
  const elemMult = getElementalMultiplier(attackElement, targetElement, targetWeakness, formula);
  const K = Math.max(1, formula.defenseConstantK);

  let singleHit = rawBase;
  if (formula.mitigationModel === 'percentage') {
    singleHit = Math.max(minFloor, rawBase * (K / (effectiveDef + K)));
    singleHit *= critMult * elemMult;
  } else if (formula.mitigationModel === 'flat_subtract') {
    singleHit = Math.max(minFloor, rawBase - effectiveDef * 0.75);
    singleHit *= critMult * elemMult;
  } else if (formula.mitigationModel === 'hybrid') {
    const sub = Math.max(minFloor, rawBase - effectiveDef * 0.35);
    singleHit = Math.max(minFloor, sub * (K / (effectiveDef * 0.7 + K)));
    singleHit *= critMult * elemMult;
  } else {
    const evalRes = evaluateFormula(formula.customDamageFormula, {
      ATK: atk,
      DEF: effectiveDef,
      MULT: multPct,
      FLAT: flatDmg,
      K,
      HP: hp,
      LEVEL: level,
      CRIT: critMult,
      ELEM: elemMult,
      IGN_DEF: ignoreDefPct,
    });
    singleHit = evalRes.error ? Math.max(minFloor, rawBase * (K / (effectiveDef + K)) * critMult * elemMult) : evalRes.value;
  }

  return Math.max(1, singleHit * Math.max(1, hitCount));
}

export function estimateAbilityDps(
  ability: PlayerAbility,
  stats: ComputedPlayerStats,
  formula: FormulaConfig,
  sampleBoss?: BossProfile
): { perCastDamage: number; dps: number; damagePerEnergy: number } {
  const def = sampleBoss?.def ?? 120;
  const perCastDamage =
    ability.type === 'Pasif' || (ability.damageMultiplierPct === 0 && ability.flatDamage === 0)
      ? 0
      : computeDamage({
          atk: stats.atk,
          def,
          multPct: ability.damageMultiplierPct,
          flatDmg: ability.flatDamage,
          hitCount: ability.hitCount,
          ignoreDefPct: ability.ignoreDefPct,
          level: stats.level,
          hp: stats.maxHp,
          critRatePct: stats.critRate,
          critDamagePct: stats.critDamage,
          canCrit: ability.canCrit,
          attackElement: ability.element,
          targetElement: sampleBoss?.element ?? 'Netral',
          targetWeakness: sampleBoss?.weakness ?? 'Tidak Ada',
          formula,
        });

  const cycleTime = Math.max(0.5, ability.cooldownSec + ability.castTimeSec);
  const dps = perCastDamage / cycleTime;
  const damagePerEnergy = ability.energyCost > 0 ? perCastDamage / ability.energyCost : 0;
  return {
    perCastDamage: Math.round(perCastDamage),
    dps: Math.round(dps * 10) / 10,
    damagePerEnergy: Math.round(damagePerEnergy * 10) / 10,
  };
}

export interface BossBalanceMetrics {
  boss: BossProfile;
  effectivePlayerDps: number;
  bossDps: number;
  estimatedTtkSec: number;
  playerSurvivalSec: number;
  status: 'Seimbang' | 'Terlalu Mudah' | 'Terlalu Sulit' | 'Burst Terlalu Cepat';
  statusReason: string;
}

export function analyzeBossBalance(
  boss: BossProfile,
  playerConfig: PlayerConfig,
  abilities: PlayerAbility[],
  formula: FormulaConfig
): BossBalanceMetrics {
  const stats = computePlayerStats(playerConfig);
  const activeAbilities = abilities.filter((a) => a.type !== 'Pasif');
  const sumAbilityDps = activeAbilities.reduce((acc, ab) => {
    const res = estimateAbilityDps(ab, stats, formula, boss);
    // Approximate real-world rotation uptime weight
    const weight =
      ab.type === 'Serangan Dasar' ? 0.55 : ab.type === 'Skill' ? 0.85 : ab.type === 'Ultimate' ? 0.7 : 0.5;
    return acc + res.dps * weight;
  }, 0);

  const effectivePlayerDps = Math.max(
    1,
    sumAbilityDps > 0 ? sumAbilityDps : computeDamage({ atk: stats.atk, def: boss.def, multPct: 100, formula })
  );

  const bossTotalHp = boss.maxHp + boss.armorShield;
  const estimatedTtkSec = bossTotalHp / effectivePlayerDps;

  const bossHit = computeDamage({
    atk: boss.atk,
    def: stats.def,
    multPct: 100,
    attackElement: boss.element,
    targetElement: 'Netral',
    targetWeakness: 'Tidak Ada',
    critRatePct: 0,
    critDamagePct: 100,
    canCrit: false,
    formula,
  });
  const bossDps = bossHit / Math.max(0.2, boss.attackIntervalSec);
  const playerSurvivalSec = stats.maxHp / Math.max(1, bossDps);

  let status: BossBalanceMetrics['status'] = 'Seimbang';
  let statusReason = `TTK berada dalam target (${formula.targetTtkMinSec}–${formula.targetTtkMaxSec} dtk).`;

  if (estimatedTtkSec < formula.targetTtkMinSec) {
    status = 'Burst Terlalu Cepat';
    statusReason = `Boss mati dalam ${Math.round(estimatedTtkSec)} dtk (di bawah batas ${formula.targetTtkMinSec} dtk). Pertimbangkan naikkan HP/DEF atau kurangi multiplier skill.`;
  } else if (playerSurvivalSec < formula.targetPlayerSurvivalMinSec * 0.6) {
    status = 'Terlalu Sulit';
    statusReason = `Player tanpa item hanya bertahan ~${Math.round(playerSurvivalSec)} dtk. Kurangi ATK boss atau tambah potensi Heal/Shield.`;
  } else if (estimatedTtkSec > formula.targetTtkMaxSec) {
    status = 'Terlalu Sulit';
    statusReason = `TTK mencapai ${Math.round(estimatedTtkSec)} dtk (melebihi target ${formula.targetTtkMaxSec} dtk). Boss terasa terlalu "spons".`;
  } else if (playerSurvivalSec > estimatedTtkSec * 2.5) {
    status = 'Terlalu Mudah';
    statusReason = `Daya tahan player ${Math.round(playerSurvivalSec)} dtk jauh di atas TTK ${Math.round(estimatedTtkSec)} dtk.`;
  }

  return {
    boss,
    effectivePlayerDps: Math.round(effectivePlayerDps * 10) / 10,
    bossDps: Math.round(bossDps * 10) / 10,
    estimatedTtkSec: Math.round(estimatedTtkSec * 10) / 10,
    playerSurvivalSec: Math.round(playerSurvivalSec * 10) / 10,
    status,
    statusReason,
  };
}

export interface TimelinePoint {
  sec: number;
  playerHp: number;
  playerHpPct: number;
  bossHp: number;
  bossHpPct: number;
  shield: number;
  event?: string;
}

export interface BattleLogEntry {
  sec: number;
  actor: 'Player' | 'Boss' | 'Item' | 'Sistem';
  action: string;
  detail: string;
}

export interface BattleSimulationResult {
  combatMode: CombatMode;
  unitLabel: 'dtk' | 'ronde';
  outcome: SimOutcome;
  durationSec: number;
  playerHpLeftPct: number;
  bossHpLeftPct: number;
  totalPlayerDamage: number;
  totalBossDamage: number;
  totalPlayerDps: number;
  totalBossDps: number;
  totalHealReceived: number;
  itemsUsedCount: number;
  extraTurnsTriggered: number;
  parriesTriggered: number;
  dodgesTriggered: number;
  staggersTriggered: number;
  finishersTriggered: number;
  customRuleTriggers: number;
  itemBreakdown: { name: string; count: number }[];
  damageBySource: { name: string; damage: number; type: string }[];
  timeline: TimelinePoint[];
  logs: BattleLogEntry[];
  recommendation: string;
}

function matchCustomRule(
  rule: CustomMechanicRule,
  ctx: {
    turn: number;
    isWeakness: boolean;
    isCrit: boolean;
    isParry: boolean;
    isStagger: boolean;
    isPhase2: boolean;
  }
): boolean {
  if (!rule.enabled) return false;
  if (rule.trigger === 'always') return true;
  if (rule.trigger === 'on_weakness') return ctx.isWeakness;
  if (rule.trigger === 'on_crit') return ctx.isCrit;
  if (rule.trigger === 'on_parry') return ctx.isParry;
  if (rule.trigger === 'on_stagger') return ctx.isStagger;
  if (rule.trigger === 'on_phase_2') return ctx.isPhase2;
  if (rule.trigger === 'every_n_turns') {
    const n = Math.max(1, Math.round(rule.triggerValue || 1));
    return ctx.turn > 0 && ctx.turn % n === 0;
  }
  return false;
}

// Deterministic pseudo-random helper so simulations stay reproducible across clicks
function detProb(seed: number, chancePct: number): boolean {
  if (chancePct >= 100) return true;
  if (chancePct <= 0) return false;
  const x = Math.sin(seed * 19.193 + 41.771) * 43758.5453;
  const r = (x - Math.floor(x)) * 100;
  return r < chancePct;
}

function runTurnBasedSimulation(params: {
  playerConfig: PlayerConfig;
  formula: FormulaConfig;
  mechanics: MechanicsConfig;
  boss: BossProfile;
  abilities: PlayerAbility[];
  items: BattleItem[];
  itemRules: ItemRule[];
  playerLevelOverride?: number;
  maxRounds?: number;
  executionProfile: PlayerExecutionProfile;
}): BattleSimulationResult {
  const {
    playerConfig,
    formula,
    mechanics,
    boss,
    abilities,
    items,
    itemRules,
    playerLevelOverride,
    maxRounds = 40,
    executionProfile,
  } = params;

  const stats = computePlayerStats(playerConfig, playerLevelOverride);
  const resLabel = mechanics.resourceLabel || 'AP';
  const maxRes = Math.max(1, stats.maxEnergy);

  const qteChance =
    executionProfile === 'perfect'
      ? 100
      : executionProfile === 'casual'
      ? Math.round(mechanics.qteSuccessRatePct * 0.5)
      : mechanics.qteSuccessRatePct;

  const parryChance =
    executionProfile === 'perfect'
      ? 100
      : executionProfile === 'casual'
      ? Math.round(mechanics.parrySuccessRatePct * 0.4)
      : mechanics.parrySuccessRatePct;

  const dodgeChance =
    executionProfile === 'perfect'
      ? 100
      : executionProfile === 'casual'
      ? Math.round(mechanics.dodgeSuccessRatePct * 0.5)
      : mechanics.dodgeSuccessRatePct;

  let playerHp = stats.maxHp;
  let playerShield = 0;
  let playerRes = Math.round(maxRes * (mechanics.startingResourcePct / 100));
  let bossHp = boss.maxHp + boss.armorShield;
  const bossTotalMaxHp = bossHp;
  let phase2Triggered = false;
  let bossStaggerGauge = 0;
  let bossStaggerTurnsLeft = 0;
  let bossAtkDownPct = 0;
  let bossAtkDownTurns = 0;
  let bossDefDownPct = 0;
  let bossDefDownTurns = 0;
  let buffAtkPct = 0;
  let buffAtkTurns = 0;
  let buffDefPct = 0;
  let buffDefTurns = 0;

  const abilityCdTurns: Record<string, number> = {};
  const itemUses: Record<string, number> = {};
  const itemUseCounts: Record<string, number> = {};
  const dmgSourceMap: Record<string, { damage: number; type: string }> = {};

  let totalPlayerDamage = 0;
  let totalBossDamage = 0;
  let totalHealReceived = 0;
  let itemsUsedCount = 0;
  let extraTurnsTriggered = 0;
  let parriesTriggered = 0;
  let dodgesTriggered = 0;
  let staggersTriggered = 0;
  let finishersTriggered = 0;
  let customRuleTriggers = 0;
  let seedCounter = 1;

  const passives = abilities.filter((a) => a.type === 'Pasif');
  const passiveAtkBonus = passives.reduce((s, p) => s + p.buffAtkPct, 0);
  const passiveDefBonus = passives.reduce((s, p) => s + p.buffDefPct, 0);

  const usable = abilities.filter((a) => a.type !== 'Pasif');
  const ultList = usable.filter((a) => a.type === 'Ultimate');
  const skillList = usable.filter((a) => a.type === 'Skill' || a.type === 'Mekanik Lain');
  const basicList = usable.filter((a) => a.type === 'Serangan Dasar');

  const addSourceDmg = (name: string, dmg: number, type: string) => {
    if (!dmgSourceMap[name]) dmgSourceMap[name] = { damage: 0, type };
    dmgSourceMap[name].damage += dmg;
  };

  let reviveAvailable = items.some(
    (it) => it.category === 'Revive' && itemRules.find((r) => r.itemId === it.id && r.enabled)
  );

  const timeline: TimelinePoint[] = [
    {
      sec: 0,
      playerHp: Math.round(playerHp),
      playerHpPct: 100,
      bossHp: Math.round(bossHp),
      bossHpPct: 100,
      shield: 0,
    },
  ];
  const logs: BattleLogEntry[] = [
    {
      sec: 0,
      actor: 'Sistem',
      action: 'Pertarungan Turn-Based Dimulai',
      detail: `Lv.${stats.level} (${stats.maxHp} HP, ${playerRes}/${maxRes} ${resLabel}) vs ${boss.name} (${bossTotalMaxHp} HP) · Profil: ${
        executionProfile === 'perfect'
          ? 'Sempurna'
          : executionProfile === 'casual'
          ? 'Pemula'
          : 'Rata-rata'
      }`,
    },
  ];

  let round = 0;
  while (round < maxRounds && playerHp > 0 && bossHp > 0) {
    round += 1;

    // Resource gain per round & tick cooldowns (in turns)
    playerRes = Math.min(maxRes, playerRes + mechanics.resourceGainPerTurn);
    for (const k of Object.keys(abilityCdTurns)) abilityCdTurns[k] = Math.max(0, abilityCdTurns[k] - 1);
    if (buffAtkTurns > 0) {
      buffAtkTurns -= 1;
      if (buffAtkTurns === 0) buffAtkPct = 0;
    }
    if (buffDefTurns > 0) {
      buffDefTurns -= 1;
      if (buffDefTurns === 0) buffDefPct = 0;
    }
    if (bossDefDownTurns > 0) {
      bossDefDownTurns -= 1;
      if (bossDefDownTurns === 0) bossDefDownPct = 0;
    }
    if (bossAtkDownTurns > 0) {
      bossAtkDownTurns -= 1;
      if (bossAtkDownTurns === 0) bossAtkDownPct = 0;
    }

    let turnsRemaining = mechanics.baseTurnsPerRound;
    let bonusTurnsUsed = 0;
    let batonChain = 0;
    let eventLabel: string | undefined;

    // Player Phase (supports Press Turn / 1 More / Baton Pass)
    while (turnsRemaining > 0 && bossHp > 0 && playerHp > 0) {
      turnsRemaining -= 1;

      // Check boss phase 2 transition
      if (
        !phase2Triggered &&
        boss.phaseCount >= 2 &&
        (bossHp / bossTotalMaxHp) * 100 <= boss.phase2ThresholdPct
      ) {
        phase2Triggered = true;
        logs.push({
          sec: round,
          actor: 'Boss',
          action: `${boss.name} Masuk Fase 2`,
          detail: `ATK ×${boss.phase2AtkMultiplier}, DEF ×${boss.phase2DefMultiplier}`,
        });
      }

      const currentBossDef =
        boss.def *
        (phase2Triggered ? boss.phase2DefMultiplier : 1) *
        Math.max(0.05, 1 - bossDefDownPct / 100);

      // Evaluate automated item use
      let usedItemThisTurn = false;
      for (const rule of itemRules) {
        if (!rule.enabled) continue;
        const item = items.find((i) => i.id === rule.itemId);
        if (!item || item.category === 'Revive') continue;
        const used = itemUses[item.id] ?? 0;
        if (used >= item.maxPerBattle) continue;

        const hpPct = (playerHp / stats.maxHp) * 100;
        const resPct = (playerRes / maxRes) * 100;
        let shouldUse = false;
        if (rule.trigger === 'hp_below_pct' && hpPct <= rule.threshold) shouldUse = true;
        if (rule.trigger === 'energy_below_pct' && resPct <= rule.threshold) shouldUse = true;
        if (rule.trigger === 'boss_phase_2' && phase2Triggered && used === 0) shouldUse = true;
        if (rule.trigger === 'battle_start' && round === 1 && used === 0) shouldUse = true;
        if (
          rule.trigger === 'interval_sec' &&
          rule.threshold > 0 &&
          round % Math.max(1, Math.round(rule.threshold)) === 0
        ) {
          shouldUse = true;
        }
        if (!shouldUse) continue;

        const drFactor = Math.max(0.2, Math.pow(1 - formula.itemDiminishingReturn / 100, used));
        const effVal = item.effectValue * drFactor;

        if (item.effectStat === 'HP') {
          const heal = Math.round(effVal);
          playerHp = Math.min(stats.maxHp, playerHp + heal);
          totalHealReceived += heal;
        } else if (item.effectStat === 'HP%') {
          const heal = Math.round(stats.maxHp * (effVal / 100));
          playerHp = Math.min(stats.maxHp, playerHp + heal);
          totalHealReceived += heal;
        } else if (item.effectStat === 'Energy') {
          playerRes = Math.min(maxRes, playerRes + Math.round(effVal));
        } else if (item.effectStat === 'Shield') {
          playerShield += Math.round(effVal);
        } else if (item.effectStat === 'Flat DMG') {
          const bomb = Math.round(effVal);
          bossHp = Math.max(0, bossHp - bomb);
          totalPlayerDamage += bomb;
          addSourceDmg(item.name, bomb, 'Item');
        } else if (item.effectStat === 'Boss DEF Down%') {
          bossDefDownPct = Math.min(80, bossDefDownPct + effVal);
          bossDefDownTurns = Math.max(2, Math.round(item.durationSec / 4) || 3);
        } else if (item.effectStat === 'ATK%') {
          buffAtkPct += effVal;
          buffAtkTurns = Math.max(2, Math.round(item.durationSec / 4) || 3);
        } else if (item.effectStat === 'DEF%') {
          buffDefPct += effVal;
          buffDefTurns = Math.max(2, Math.round(item.durationSec / 4) || 3);
        }

        itemUses[item.id] = used + 1;
        itemUseCounts[item.name] = (itemUseCounts[item.name] ?? 0) + 1;
        itemsUsedCount += 1;
        eventLabel = `Item: ${item.name}`;
        usedItemThisTurn = true;
        if (logs.length < 180) {
          logs.push({
            sec: round,
            actor: 'Item',
            action: `Pakai ${item.name}`,
            detail: `${item.effectStat} +${Math.round(effVal)} (${mechanics.itemConsumesTurn ? 'pakai 1 giliran' : 'aksi bebas'})`,
          });
        }
        break;
      }

      if (usedItemThisTurn && mechanics.itemConsumesTurn) continue;
      if (bossHp <= 0) break;

      // Pick best ability prioritizing weakness exploitation in Press Turn mode!
      const affordable = usable.filter(
        (a) => (abilityCdTurns[a.id] ?? 0) <= 0 && playerRes >= a.energyCost
      );
      const weaknessPick =
        mechanics.extraTurnOnWeakness && boss.weakness !== 'Tidak Ada'
          ? affordable.find((a) => a.element === boss.weakness)
          : undefined;
      const pick =
        ultList.find((a) => (abilityCdTurns[a.id] ?? 0) <= 0 && playerRes >= a.energyCost) ||
        weaknessPick ||
        skillList.find((a) => (abilityCdTurns[a.id] ?? 0) <= 0 && playerRes >= a.energyCost) ||
        basicList[0];

      const isWeakness = Boolean(
        pick && boss.weakness !== 'Tidak Ada' && pick.element === boss.weakness
      );
      const isResist = Boolean(
        pick &&
          pick.element === boss.element &&
          pick.element !== 'Netral' &&
          pick.element !== 'Fisik'
      );
      const didCrit = Boolean(
        pick?.canCrit && detProb(seedCounter++ + round * 7, stats.critRate)
      );
      const isStaggeredNow = bossStaggerTurnsLeft > 0;

      // Evaluate custom rules before damage
      let customDmgBonusPct = 0;
      const activeCustomNotes: string[] = [];
      for (const rule of mechanics.customRules) {
        if (
          !matchCustomRule(rule, {
            turn: round,
            isWeakness,
            isCrit: didCrit,
            isParry: false,
            isStagger: isStaggeredNow,
            isPhase2: phase2Triggered,
          })
        ) {
          continue;
        }
        customRuleTriggers += 1;
        if (rule.effectType === 'bonus_dmg_pct') {
          customDmgBonusPct += rule.effectValue;
          activeCustomNotes.push(`${rule.name} +${rule.effectValue}% DMG`);
        } else if (rule.effectType === 'heal_pct') {
          const h = Math.round(stats.maxHp * (rule.effectValue / 100));
          playerHp = Math.min(stats.maxHp, playerHp + h);
          totalHealReceived += h;
        } else if (rule.effectType === 'gain_resource') {
          playerRes = Math.min(maxRes, playerRes + Math.round(rule.effectValue));
        } else if (rule.effectType === 'stagger_add' && mechanics.staggerEnabled) {
          bossStaggerGauge += rule.effectValue;
        } else if (rule.effectType === 'extra_turn' && bonusTurnsUsed < mechanics.maxBonusTurnsPerRound) {
          turnsRemaining += Math.max(1, Math.round(rule.effectValue));
          bonusTurnsUsed += 1;
          extraTurnsTriggered += 1;
        } else if (rule.effectType === 'self_hp_cost_pct') {
          playerHp = Math.max(1, playerHp - Math.round(stats.maxHp * (Math.abs(rule.effectValue) / 100)));
        } else if (rule.effectType === 'boss_atk_down_pct') {
          bossAtkDownPct = Math.min(70, bossAtkDownPct + Math.abs(rule.effectValue));
          bossAtkDownTurns = Math.max(bossAtkDownTurns, 2);
        }
      }

      const batonMult =
        mechanics.batonPassEnabled && batonChain > 0
          ? 1 + (batonChain * mechanics.batonPassDamageStepPct) / 100
          : 1;
      const qteSuccess = mechanics.qteEnabled && detProb(seedCounter++ + round * 13, qteChance);
      const qteMult = qteSuccess ? 1 + mechanics.qteBonusDamagePct / 100 : 1;
      const staggerMult = isStaggeredNow ? mechanics.staggerDamageMultiplierPct / 100 : 1;
      const customMult = 1 + customDmgBonusPct / 100;

      const curAtk = stats.atk * (1 + (passiveAtkBonus + buffAtkPct) / 100);

      if (pick) {
        playerRes = Math.max(0, playerRes - pick.energyCost);
        playerRes = Math.min(maxRes, playerRes + pick.energyGain);
        abilityCdTurns[pick.id] = pick.cooldownSec > 0 ? Math.max(1, Math.round(pick.cooldownSec / 5)) : 0;

        let dmg = 0;
        if (pick.damageMultiplierPct > 0 || pick.flatDamage > 0) {
          dmg =
            computeDamage({
              atk: curAtk,
              def: currentBossDef,
              multPct: pick.damageMultiplierPct,
              flatDmg: pick.flatDamage,
              hitCount: pick.hitCount,
              ignoreDefPct: pick.ignoreDefPct,
              level: stats.level,
              hp: stats.maxHp,
              critRatePct: didCrit ? 100 : 0,
              critDamagePct: stats.critDamage,
              canCrit: didCrit,
              attackElement: pick.element,
              targetElement: boss.element,
              targetWeakness: boss.weakness,
              formula: { ...formula, critFormulaMode: didCrit ? 'always' : 'never' },
            }) *
            batonMult *
            qteMult *
            staggerMult *
            customMult;

          bossHp = Math.max(0, bossHp - dmg);
          totalPlayerDamage += dmg;
          addSourceDmg(pick.name, dmg, pick.type);
        }

        if (pick.healPct > 0) {
          const heal = Math.round(stats.maxHp * (pick.healPct / 100));
          playerHp = Math.min(stats.maxHp, playerHp + heal);
          totalHealReceived += heal;
        }
        if (pick.shieldPct > 0) playerShield += Math.round(stats.maxHp * (pick.shieldPct / 100));
        if (pick.buffAtkPct > 0) {
          buffAtkPct = Math.max(buffAtkPct, pick.buffAtkPct);
          buffAtkTurns = Math.max(2, Math.round(pick.buffDurationSec / 4) || 2);
        }
        if (pick.buffDefPct > 0) {
          buffDefPct = Math.max(buffDefPct, pick.buffDefPct);
          buffDefTurns = Math.max(2, Math.round(pick.buffDurationSec / 4) || 2);
        }

        const tags: string[] = [];
        if (isWeakness) tags.push('Kelemahan!');
        if (didCrit) tags.push('Crit');
        if (qteSuccess) tags.push('QTE');
        if (batonChain > 0 && mechanics.batonPassEnabled) tags.push(`Baton ×${batonMult.toFixed(2)}`);
        if (isStaggeredNow) tags.push('Break');
        if (activeCustomNotes.length > 0) tags.push(activeCustomNotes.join(', '));

        if (logs.length < 180) {
          logs.push({
            sec: round,
            actor: 'Player',
            action: `${pick.type}: ${pick.name}`,
            detail: `${Math.round(dmg).toLocaleString('id-ID')} dmg${tags.length ? ` · ${tags.join(' · ')}` : ''}`,
          });
        }

        // Press Turn / 1 More logic
        if (
          ((mechanics.extraTurnOnWeakness && isWeakness) ||
            (mechanics.extraTurnOnCrit && didCrit)) &&
          bonusTurnsUsed < mechanics.maxBonusTurnsPerRound &&
          bossHp > 0
        ) {
          turnsRemaining += 1;
          bonusTurnsUsed += 1;
          extraTurnsTriggered += 1;
          batonChain += 1;
          if (logs.length < 180) {
            logs.push({
              sec: round,
              actor: 'Sistem',
              action: '1 More / Press Turn!',
              detail: `Mendapat giliran ekstra${mechanics.batonPassEnabled ? ` (Baton Pass #${batonChain})` : ''}`,
            });
          }
        } else if (mechanics.resistTurnPenalty && isResist && turnsRemaining > 0) {
          turnsRemaining = Math.max(0, turnsRemaining - 1);
          if (logs.length < 180) {
            logs.push({
              sec: round,
              actor: 'Sistem',
              action: 'Resist Penalty',
              detail: 'Serangan tertahan elemen — kehilangan 1 ikon giliran tambahan.',
            });
          }
        }

        // Stagger / Break accumulation
        if (mechanics.staggerEnabled && bossStaggerTurnsLeft <= 0 && bossHp > 0) {
          const added =
            mechanics.staggerPerHit * Math.max(1, pick.hitCount) * 0.6 +
            (isWeakness ? mechanics.staggerWeaknessBonus : 0);
          bossStaggerGauge += added;
          if (bossStaggerGauge >= mechanics.staggerGaugeMax) {
            bossStaggerGauge = 0;
            bossStaggerTurnsLeft = mechanics.staggerSkipTurns;
            staggersTriggered += 1;
            eventLabel = 'Boss Break!';
            if (logs.length < 180) {
              logs.push({
                sec: round,
                actor: 'Sistem',
                action: `${boss.name} Break / Stagger!`,
                detail: `Boss kehilangan ${mechanics.staggerSkipTurns} giliran & menerima ${mechanics.staggerDamageMultiplierPct}% damage.`,
              });
            }

            // Trigger All-Out Attack / Gradient Finisher!
            if (mechanics.finisherEnabled && bossHp > 0) {
              const finDmg = computeDamage({
                atk: curAtk,
                def: currentBossDef,
                multPct: mechanics.finisherMultiplierPct,
                ignoreDefPct: 30,
                canCrit: false,
                formula,
              });
              bossHp = Math.max(0, bossHp - finDmg);
              totalPlayerDamage += finDmg;
              finishersTriggered += 1;
              addSourceDmg(mechanics.finisherName, finDmg, 'Finisher');
              if (logs.length < 180) {
                logs.push({
                  sec: round,
                  actor: 'Player',
                  action: mechanics.finisherName,
                  detail: `${Math.round(finDmg).toLocaleString('id-ID')} damage penutup!`,
                });
              }
            }
          }
        }
      } else {
        // Fallback basic attack
        const dmg = computeDamage({
          atk: curAtk,
          def: currentBossDef,
          multPct: 100,
          formula,
        });
        bossHp = Math.max(0, bossHp - dmg);
        totalPlayerDamage += dmg;
        addSourceDmg('Serangan Dasar', dmg, 'Serangan Dasar');
      }
    }

    // Boss Turn
    if (bossHp > 0 && playerHp > 0) {
      if (bossStaggerTurnsLeft > 0) {
        bossStaggerTurnsLeft -= 1;
        if (logs.length < 180) {
          logs.push({
            sec: round,
            actor: 'Boss',
            action: `${boss.name} Terstun (Break)`,
            detail: 'Melewatkan giliran karena Stagger.',
          });
        }
      } else {
        const isEnraged =
          boss.enrageTimeSec > 0 && round >= Math.max(6, Math.round(boss.enrageTimeSec / 8));
        const curBossAtk =
          boss.atk *
          (phase2Triggered ? boss.phase2AtkMultiplier : 1) *
          (isEnraged ? boss.enrageAtkMultiplier : 1) *
          Math.max(0.25, 1 - bossAtkDownPct / 100);
        const curPlayerDef = stats.def * (1 + (passiveDefBonus + buffDefPct) / 100);

        let bDmg = computeDamage({
          atk: curBossAtk,
          def: curPlayerDef,
          multPct: 100,
          canCrit: false,
          attackElement: boss.element,
          formula,
        });

        // Apply custom damage reduction rules
        let extraDr = 0;
        for (const r of mechanics.customRules) {
          if (
            r.effectType === 'dmg_reduction_pct' &&
            matchCustomRule(r, {
              turn: round,
              isWeakness: false,
              isCrit: false,
              isParry: false,
              isStagger: false,
              isPhase2: phase2Triggered,
            })
          ) {
            extraDr += r.effectValue;
          }
        }
        bDmg *= Math.max(0.1, 1 - extraDr / 100);

        // Reactive Parry / Dodge (Expedition 33 style!)
        let parried = false;
        let dodged = false;
        if (
          mechanics.reactiveDefenseMode === 'parry_dodge' &&
          detProb(seedCounter++ + round * 17, parryChance)
        ) {
          parried = true;
          parriesTriggered += 1;
          bDmg *= Math.max(0, 1 - mechanics.parryDamageReductionPct / 100);
          playerRes = Math.min(maxRes, playerRes + mechanics.parryResourceGain);

          // Trigger on_parry custom rules
          for (const r of mechanics.customRules) {
            if (r.enabled && r.trigger === 'on_parry') {
              customRuleTriggers += 1;
              if (r.effectType === 'stagger_add' && mechanics.staggerEnabled) {
                bossStaggerGauge += r.effectValue;
              } else if (r.effectType === 'gain_resource') {
                playerRes = Math.min(maxRes, playerRes + Math.round(r.effectValue));
              }
            }
          }

          // Counterattack!
          if (mechanics.parryCounterMultiplierPct > 0 && bossHp > 0) {
            const curBossDef = boss.def * (phase2Triggered ? boss.phase2DefMultiplier : 1);
            const counterDmg = computeDamage({
              atk: stats.atk * (1 + (passiveAtkBonus + buffAtkPct) / 100),
              def: curBossDef,
              multPct: mechanics.parryCounterMultiplierPct,
              canCrit: true,
              critRatePct: stats.critRate,
              critDamagePct: stats.critDamage,
              formula,
            });
            bossHp = Math.max(0, bossHp - counterDmg);
            totalPlayerDamage += counterDmg;
            addSourceDmg('Parry Counter', counterDmg, 'Counter');
            if (logs.length < 180) {
              logs.push({
                sec: round,
                actor: 'Player',
                action: 'Parry Sukses & Counter!',
                detail: `+${mechanics.parryResourceGain} ${resLabel} · Counter ${Math.round(counterDmg).toLocaleString('id-ID')} dmg`,
              });
            }
          }
        } else if (
          (mechanics.reactiveDefenseMode === 'dodge_only' ||
            mechanics.reactiveDefenseMode === 'parry_dodge') &&
          detProb(seedCounter++ + round * 23, dodgeChance)
        ) {
          dodged = true;
          dodgesTriggered += 1;
          bDmg = 0;
          if (logs.length < 180) {
            logs.push({
              sec: round,
              actor: 'Player',
              action: 'Dodge Sukses',
              detail: `Menghindari serangan ${boss.name}.`,
            });
          }
        }

        if (!dodged && (!parried || bDmg > 0)) {
          totalBossDamage += bDmg;
          let rem = bDmg;
          if (playerShield > 0) {
            const absorbed = Math.min(playerShield, rem);
            playerShield -= absorbed;
            rem -= absorbed;
          }
          playerHp = Math.max(0, playerHp - rem);

          if (playerHp <= 0 && reviveAvailable) {
            const revItem = items.find(
              (it) =>
                it.category === 'Revive' && itemRules.find((r) => r.itemId === it.id && r.enabled)
            );
            if (revItem) {
              reviveAvailable = false;
              const revHp =
                revItem.effectStat === 'HP%'
                  ? Math.round(stats.maxHp * (revItem.effectValue / 100))
                  : Math.max(Math.round(stats.maxHp * 0.4), Math.round(revItem.effectValue));
              playerHp = Math.min(stats.maxHp, revHp);
              totalHealReceived += playerHp;
              itemsUsedCount += 1;
              itemUseCounts[revItem.name] = (itemUseCounts[revItem.name] ?? 0) + 1;
              logs.push({
                sec: round,
                actor: 'Item',
                action: `Revive: ${revItem.name}`,
                detail: `Bangkit kembali dengan ${playerHp.toLocaleString('id-ID')} HP`,
              });
            }
          }

          if (logs.length < 180) {
            logs.push({
              sec: round,
              actor: 'Boss',
              action: `${boss.name} Menyerang${isEnraged ? ' (Enrage)' : ''}`,
              detail: `${Math.round(bDmg).toLocaleString('id-ID')} dmg (HP player ${Math.round(playerHp).toLocaleString('id-ID')})`,
            });
          }
        }
      }
    }

    timeline.push({
      sec: round,
      playerHp: Math.round(playerHp),
      playerHpPct: Math.round((playerHp / stats.maxHp) * 1000) / 10,
      bossHp: Math.round(bossHp),
      bossHpPct: Math.round((bossHp / bossTotalMaxHp) * 1000) / 10,
      shield: Math.round(playerShield),
      event: eventLabel,
    });
  }

  const outcome: SimOutcome = bossHp <= 0 ? 'Menang' : playerHp <= 0 ? 'Kalah' : 'Timeout';
  const durationSec = Math.max(1, round);
  const playerHpLeftPct = Math.round((playerHp / stats.maxHp) * 1000) / 10;
  const bossHpLeftPct = Math.round((bossHp / bossTotalMaxHp) * 1000) / 10;
  const totalPlayerDps = Math.round((totalPlayerDamage / durationSec) * 10) / 10;
  const totalBossDps = Math.round((totalBossDamage / durationSec) * 10) / 10;

  let recommendation = '';
  if (outcome === 'Menang' && round <= 3) {
    recommendation = `Boss kalah sangat cepat dalam ${round} ronde (${extraTurnsTriggered} extra turn, ${parriesTriggered} parry). Naikkan HP boss atau kurangi bonus Break/Finisher.`;
  } else if (outcome === 'Menang' && playerHpLeftPct > 75 && itemsUsedCount === 0) {
    recommendation = `Player menang nyaman dalam ${round} ronde tanpa item (${parriesTriggered} parry, ${staggersTriggered} break). Pertimbangkan naikkan ATK boss atau perketat tingkat parry.`;
  } else if (outcome === 'Menang') {
    recommendation = `Pertarungan selesai dalam ${round} ronde dengan sisa HP ${playerHpLeftPct}% (${itemsUsedCount} item, ${extraTurnsTriggered} extra turn, ${parriesTriggered} parry). Ritme mekanik sudah terasa hidup.`;
  } else if (outcome === 'Kalah') {
    recommendation = `Player kalah di ronde ${round} (sisa HP boss ${bossHpLeftPct}%). Tambah potensi Heal/Shield, turunkan ATK boss, atau kurangi biaya ${resLabel}.`;
  } else {
    recommendation = `Mencapai batas ${maxRounds} ronde dengan sisa HP boss ${bossHpLeftPct}%. Turunkan HP/DEF boss atau tingkatkan multiplier skill/finisher.`;
  }

  return {
    combatMode: 'turn_based',
    unitLabel: 'ronde',
    outcome,
    durationSec,
    playerHpLeftPct,
    bossHpLeftPct,
    totalPlayerDamage: Math.round(totalPlayerDamage),
    totalBossDamage: Math.round(totalBossDamage),
    totalPlayerDps,
    totalBossDps,
    totalHealReceived: Math.round(totalHealReceived),
    itemsUsedCount,
    extraTurnsTriggered,
    parriesTriggered,
    dodgesTriggered,
    staggersTriggered,
    finishersTriggered,
    customRuleTriggers,
    itemBreakdown: Object.entries(itemUseCounts).map(([name, count]) => ({ name, count })),
    damageBySource: Object.entries(dmgSourceMap)
      .map(([name, v]) => ({ name, damage: Math.round(v.damage), type: v.type }))
      .sort((a, b) => b.damage - a.damage),
    timeline,
    logs,
    recommendation,
  };
}

export function runBattleSimulation(params: {
  playerConfig: PlayerConfig;
  formula: FormulaConfig;
  mechanics?: MechanicsConfig;
  boss: BossProfile;
  abilities: PlayerAbility[];
  items: BattleItem[];
  itemRules: ItemRule[];
  playerLevelOverride?: number;
  maxDurationSec?: number;
  executionProfile?: PlayerExecutionProfile;
}): BattleSimulationResult {
  const mechanics = params.mechanics ?? DEFAULT_MECHANICS_CONFIG;
  if (mechanics.combatMode === 'turn_based') {
    return runTurnBasedSimulation({
      playerConfig: params.playerConfig,
      formula: params.formula,
      mechanics,
      boss: params.boss,
      abilities: params.abilities,
      items: params.items,
      itemRules: params.itemRules,
      playerLevelOverride: params.playerLevelOverride,
      maxRounds: Math.min(80, Math.max(8, Math.round((params.maxDurationSec ?? 180) / 4))),
      executionProfile: params.executionProfile ?? 'average',
    });
  }

  const {
    playerConfig,
    formula,
    boss,
    abilities,
    items,
    itemRules,
    playerLevelOverride,
    maxDurationSec = 180,
  } = params;

  const stats = computePlayerStats(playerConfig, playerLevelOverride);
  const dt = 0.5;

  let playerHp = stats.maxHp;
  let playerShield = 0;
  let playerEnergy = stats.maxEnergy * 0.4;
  let bossHp = boss.maxHp + boss.armorShield;
  const bossTotalMaxHp = bossHp;
  let phase2Triggered = false;
  let enrageTriggered = false;

  // Active buffs
  const activeBuffs: { stat: string; value: number; expiresAt: number }[] = [];
  let bossDefDownPct = 0;
  let bossDefDownExpires = 0;

  // Cooldown tracking
  const abilityCd: Record<string, number> = {};
  const itemCd: Record<string, number> = {};
  const itemUses: Record<string, number> = {};
  const itemUseCounts: Record<string, number> = {};
  const dmgSourceMap: Record<string, { damage: number; type: string }> = {};

  let totalPlayerDamage = 0;
  let totalBossDamage = 0;
  let totalHealReceived = 0;
  let itemsUsedCount = 0;
  let bossAttackTimer = boss.attackIntervalSec;
  let playerGcd = 0;

  const timeline: TimelinePoint[] = [
    {
      sec: 0,
      playerHp: Math.round(playerHp),
      playerHpPct: 100,
      bossHp: Math.round(bossHp),
      bossHpPct: 100,
      shield: 0,
    },
  ];
  const logs: BattleLogEntry[] = [
    {
      sec: 0,
      actor: 'Sistem',
      action: 'Pertarungan Dimulai',
      detail: `Player Lv.${stats.level} (HP ${stats.maxHp}, ATK ${stats.atk}) vs ${boss.name} (HP ${bossTotalMaxHp})`,
    },
  ];

  // Passive stat bonuses
  const passives = abilities.filter((a) => a.type === 'Pasif');
  const passiveAtkBonus = passives.reduce((s, p) => s + p.buffAtkPct, 0);
  const passiveDefBonus = passives.reduce((s, p) => s + p.buffDefPct, 0);

  const usableAbilities = abilities.filter((a) => a.type !== 'Pasif');
  const ultList = usableAbilities.filter((a) => a.type === 'Ultimate');
  const skillList = usableAbilities.filter((a) => a.type === 'Skill' || a.type === 'Mekanik Lain');
  const basicList = usableAbilities.filter((a) => a.type === 'Serangan Dasar');

  const getBuffSum = (stat: string, t: number) =>
    activeBuffs.filter((b) => b.stat === stat && b.expiresAt > t).reduce((s, b) => s + b.value, 0);

  const addSourceDmg = (name: string, dmg: number, type: string) => {
    if (!dmgSourceMap[name]) dmgSourceMap[name] = { damage: 0, type };
    dmgSourceMap[name].damage += dmg;
  };

  let t = 0;
  let nextTimelineSec = 2;
  let reviveAvailable = items.some(
    (it) => it.category === 'Revive' && itemRules.find((r) => r.itemId === it.id && r.enabled)
  );

  while (t < maxDurationSec && playerHp > 0 && bossHp > 0) {
    t = Math.round((t + dt) * 10) / 10;

    // Energy regen
    playerEnergy = Math.min(stats.maxEnergy, playerEnergy + stats.energyRegen * dt);

    // Tick cooldowns
    for (const key of Object.keys(abilityCd)) abilityCd[key] = Math.max(0, abilityCd[key] - dt);
    for (const key of Object.keys(itemCd)) itemCd[key] = Math.max(0, itemCd[key] - dt);
    playerGcd = Math.max(0, playerGcd - dt);
    bossAttackTimer -= dt;

    if (t > bossDefDownExpires) bossDefDownPct = 0;

    // Check boss phase 2
    const bossHpPct = (bossHp / bossTotalMaxHp) * 100;
    if (!phase2Triggered && boss.phaseCount >= 2 && bossHpPct <= boss.phase2ThresholdPct) {
      phase2Triggered = true;
      logs.push({
        sec: t,
        actor: 'Boss',
        action: `${boss.name} Masuk Fase 2`,
        detail: `ATK x${boss.phase2AtkMultiplier}, DEF x${boss.phase2DefMultiplier}`,
      });
    }

    // Check boss enrage
    if (!enrageTriggered && boss.enrageTimeSec > 0 && t >= boss.enrageTimeSec) {
      enrageTriggered = true;
      logs.push({
        sec: t,
        actor: 'Boss',
        action: `${boss.name} Enrage!`,
        detail: `Waktu habis — ATK Boss naik x${boss.enrageAtkMultiplier}`,
      });
    }

    const currentBossDef =
      boss.def *
      (phase2Triggered ? boss.phase2DefMultiplier : 1) *
      Math.max(0.05, 1 - bossDefDownPct / 100);
    const currentBossAtk =
      boss.atk *
      (phase2Triggered ? boss.phase2AtkMultiplier : 1) *
      (enrageTriggered ? boss.enrageAtkMultiplier : 1);

    // Evaluate item rules
    let eventLabel: string | undefined;
    for (const rule of itemRules) {
      if (!rule.enabled) continue;
      const item = items.find((i) => i.id === rule.itemId);
      if (!item || item.category === 'Revive') continue;
      const used = itemUses[item.id] ?? 0;
      if (used >= item.maxPerBattle) continue;
      if ((itemCd[item.id] ?? 0) > 0) continue;

      const hpPct = (playerHp / stats.maxHp) * 100;
      const enPct = stats.maxEnergy > 0 ? (playerEnergy / stats.maxEnergy) * 100 : 100;
      let shouldUse = false;
      if (rule.trigger === 'hp_below_pct' && hpPct <= rule.threshold) shouldUse = true;
      if (rule.trigger === 'energy_below_pct' && enPct <= rule.threshold) shouldUse = true;
      if (rule.trigger === 'boss_phase_2' && phase2Triggered) shouldUse = true;
      if (rule.trigger === 'battle_start' && t <= 1.0) shouldUse = true;
      if (rule.trigger === 'interval_sec' && rule.threshold > 0 && t % rule.threshold < dt) {
        shouldUse = true;
      }

      if (!shouldUse) continue;

      // Diminishing return per subsequent use of the same item
      const drFactor = Math.max(0.2, Math.pow(1 - formula.itemDiminishingReturn / 100, used));
      const effVal = item.effectValue * drFactor;

      if (item.effectStat === 'HP') {
        const heal = Math.round(effVal);
        playerHp = Math.min(stats.maxHp, playerHp + heal);
        totalHealReceived += heal;
      } else if (item.effectStat === 'HP%') {
        const heal = Math.round(stats.maxHp * (effVal / 100));
        playerHp = Math.min(stats.maxHp, playerHp + heal);
        totalHealReceived += heal;
      } else if (item.effectStat === 'Energy') {
        playerEnergy = Math.min(stats.maxEnergy, playerEnergy + effVal);
      } else if (item.effectStat === 'Shield') {
        playerShield += Math.round(effVal);
      } else if (item.effectStat === 'Flat DMG') {
        const bombDmg = Math.round(effVal);
        bossHp = Math.max(0, bossHp - bombDmg);
        totalPlayerDamage += bombDmg;
        addSourceDmg(item.name, bombDmg, 'Item');
      } else if (item.effectStat === 'Boss DEF Down%') {
        bossDefDownPct = Math.min(80, bossDefDownPct + effVal);
        bossDefDownExpires = t + Math.max(1, item.durationSec);
      } else {
        activeBuffs.push({
          stat: item.effectStat,
          value: effVal,
          expiresAt: t + Math.max(1, item.durationSec),
        });
      }

      itemUses[item.id] = used + 1;
      itemUseCounts[item.name] = (itemUseCounts[item.name] ?? 0) + 1;
      itemCd[item.id] = item.cooldownSec;
      itemsUsedCount += 1;
      eventLabel = `Item: ${item.name}`;

      if (logs.length < 140) {
        logs.push({
          sec: t,
          actor: 'Item',
          action: `Gunakan ${item.name}`,
          detail: `${item.effectStat} ${item.effectValue > 0 ? '+' : ''}${Math.round(effVal)} (efek ${Math.round(drFactor * 100)}%)`,
        });
      }
      break;
    }

    // Player action (Priority: Ultimate > Skill > Basic Attack)
    if (playerGcd <= 0 && bossHp > 0) {
      const pick =
        ultList.find((a) => (abilityCd[a.id] ?? 0) <= 0 && playerEnergy >= a.energyCost) ||
        skillList.find((a) => (abilityCd[a.id] ?? 0) <= 0 && playerEnergy >= a.energyCost) ||
        basicList.find((a) => (abilityCd[a.id] ?? 0) <= 0);

      const curAtk = stats.atk * (1 + (passiveAtkBonus + getBuffSum('ATK%', t)) / 100);
      const curCritRate = Math.min(100, stats.critRate + getBuffSum('Crit Rate%', t));
      const curCritDmg = stats.critDamage + getBuffSum('Crit DMG%', t);

      if (pick) {
        playerEnergy = Math.max(0, playerEnergy - pick.energyCost);
        playerEnergy = Math.min(stats.maxEnergy, playerEnergy + pick.energyGain);
        abilityCd[pick.id] = pick.cooldownSec;
        playerGcd = Math.max(0.5, pick.castTimeSec || 0.8);

        if (pick.damageMultiplierPct > 0 || pick.flatDamage > 0) {
          const dmg = computeDamage({
            atk: curAtk,
            def: currentBossDef,
            multPct: pick.damageMultiplierPct,
            flatDmg: pick.flatDamage,
            hitCount: pick.hitCount,
            ignoreDefPct: pick.ignoreDefPct,
            level: stats.level,
            hp: stats.maxHp,
            critRatePct: curCritRate,
            critDamagePct: curCritDmg,
            canCrit: pick.canCrit,
            attackElement: pick.element,
            targetElement: boss.element,
            targetWeakness: boss.weakness,
            formula,
          });
          bossHp = Math.max(0, bossHp - dmg);
          totalPlayerDamage += dmg;
          addSourceDmg(pick.name, dmg, pick.type);

          if (logs.length < 140 && (pick.type !== 'Serangan Dasar' || t <= 6)) {
            logs.push({
              sec: t,
              actor: 'Player',
              action: `${pick.type}: ${pick.name}`,
              detail: `${Math.round(dmg).toLocaleString('id-ID')} damage`,
            });
          }
        }

        if (pick.healPct > 0) {
          const heal = Math.round(stats.maxHp * (pick.healPct / 100));
          playerHp = Math.min(stats.maxHp, playerHp + heal);
          totalHealReceived += heal;
        }
        if (pick.shieldPct > 0) {
          playerShield += Math.round(stats.maxHp * (pick.shieldPct / 100));
        }
        if (pick.buffAtkPct > 0) {
          activeBuffs.push({ stat: 'ATK%', value: pick.buffAtkPct, expiresAt: t + Math.max(1, pick.buffDurationSec) });
        }
        if (pick.buffDefPct > 0) {
          activeBuffs.push({ stat: 'DEF%', value: pick.buffDefPct, expiresAt: t + Math.max(1, pick.buffDurationSec) });
        }
      } else if (usableAbilities.length === 0) {
        // Fallback basic strike if user hasn't added abilities yet
        playerGcd = 1.0;
        const dmg = computeDamage({
          atk: curAtk,
          def: currentBossDef,
          multPct: 100,
          level: stats.level,
          hp: stats.maxHp,
          critRatePct: curCritRate,
          critDamagePct: curCritDmg,
          formula,
        });
        bossHp = Math.max(0, bossHp - dmg);
        totalPlayerDamage += dmg;
        addSourceDmg('Serangan Default', dmg, 'Serangan Dasar');
      }
    }

    // Boss attack
    if (bossAttackTimer <= 0 && bossHp > 0) {
      bossAttackTimer = Math.max(0.4, boss.attackIntervalSec);
      const curPlayerDef = stats.def * (1 + (passiveDefBonus + getBuffSum('DEF%', t)) / 100);
      const bDmg = computeDamage({
        atk: currentBossAtk,
        def: curPlayerDef,
        multPct: 100,
        critRatePct: 0,
        critDamagePct: 100,
        canCrit: false,
        attackElement: boss.element,
        targetElement: 'Netral',
        targetWeakness: 'Tidak Ada',
        formula,
      });

      totalBossDamage += bDmg;
      let rem = bDmg;
      if (playerShield > 0) {
        const absorbed = Math.min(playerShield, rem);
        playerShield -= absorbed;
        rem -= absorbed;
      }
      playerHp = Math.max(0, playerHp - rem);

      if (playerHp <= 0 && reviveAvailable) {
        const reviveItem = items.find(
          (it) => it.category === 'Revive' && itemRules.find((r) => r.itemId === it.id && r.enabled)
        );
        if (reviveItem) {
          reviveAvailable = false;
          const reviveHp =
            reviveItem.effectStat === 'HP%'
              ? Math.round(stats.maxHp * (reviveItem.effectValue / 100))
              : Math.max(Math.round(stats.maxHp * 0.4), Math.round(reviveItem.effectValue));
          playerHp = Math.min(stats.maxHp, reviveHp);
          totalHealReceived += playerHp;
          itemsUsedCount += 1;
          itemUseCounts[reviveItem.name] = (itemUseCounts[reviveItem.name] ?? 0) + 1;
          eventLabel = `Revive: ${reviveItem.name}`;
          logs.push({
            sec: t,
            actor: 'Item',
            action: `Revive: ${reviveItem.name}`,
            detail: `Bangkit kembali dengan ${playerHp.toLocaleString('id-ID')} HP`,
          });
        }
      }

      if (logs.length < 140 && (t % 4 < boss.attackIntervalSec || playerHp <= 0)) {
        logs.push({
          sec: t,
          actor: 'Boss',
          action: `${boss.name} Menyerang`,
          detail: `${Math.round(bDmg).toLocaleString('id-ID')} damage (sisa HP player ${Math.round(playerHp).toLocaleString('id-ID')})`,
        });
      }
    }

    // Record timeline snapshot
    if (t >= nextTimelineSec || playerHp <= 0 || bossHp <= 0 || eventLabel) {
      timeline.push({
        sec: t,
        playerHp: Math.round(playerHp),
        playerHpPct: Math.round((playerHp / stats.maxHp) * 1000) / 10,
        bossHp: Math.round(bossHp),
        bossHpPct: Math.round((bossHp / bossTotalMaxHp) * 1000) / 10,
        shield: Math.round(playerShield),
        event: eventLabel,
      });
      if (t >= nextTimelineSec) nextTimelineSec += 2;
    }
  }

  const outcome: SimOutcome = bossHp <= 0 ? 'Menang' : playerHp <= 0 ? 'Kalah' : 'Timeout';
  const durationSec = Math.max(0.5, t);
  const playerHpLeftPct = Math.round((playerHp / stats.maxHp) * 1000) / 10;
  const bossHpLeftPct = Math.round((bossHp / bossTotalMaxHp) * 1000) / 10;
  const totalPlayerDps = Math.round((totalPlayerDamage / durationSec) * 10) / 10;
  const totalBossDps = Math.round((totalBossDamage / durationSec) * 10) / 10;

  let recommendation = '';
  if (outcome === 'Menang' && durationSec < formula.targetTtkMinSec) {
    recommendation = `Boss kalah terlalu cepat (${durationSec} dtk < target ${formula.targetTtkMinSec} dtk). Naikkan HP/DEF boss atau kurangi scaling Ultimate.`;
  } else if (outcome === 'Menang' && playerHpLeftPct > 70 && itemsUsedCount === 0) {
    recommendation = `Pertarungan terlalu mudah — player menang tanpa memakai item dengan sisa HP ${playerHpLeftPct}%. Naikkan ATK boss atau percepat interval serangan.`;
  } else if (outcome === 'Menang') {
    recommendation = `Durasi ${durationSec} dtk dengan sisa HP ${playerHpLeftPct}% dan ${itemsUsedCount} item terpakai. Ritme battle tergolong seimbang.`;
  } else if (outcome === 'Kalah') {
    recommendation = `Player gugur di detik ${durationSec} (sisa HP boss ${bossHpLeftPct}%). Tambah efektivitas Heal/Shield, turunkan ATK boss, atau kurangi cooldown skill defensif.`;
  } else {
    recommendation = `Battle mencapai batas waktu ${maxDurationSec} dtk dengan sisa HP boss ${bossHpLeftPct}%. Turunkan HP/DEF boss atau naikkan DPS player.`;
  }

  return {
    combatMode: 'realtime',
    unitLabel: 'dtk',
    outcome,
    durationSec,
    playerHpLeftPct,
    bossHpLeftPct,
    totalPlayerDamage: Math.round(totalPlayerDamage),
    totalBossDamage: Math.round(totalBossDamage),
    totalPlayerDps,
    totalBossDps,
    totalHealReceived: Math.round(totalHealReceived),
    itemsUsedCount,
    extraTurnsTriggered: 0,
    parriesTriggered: 0,
    dodgesTriggered: 0,
    staggersTriggered: 0,
    finishersTriggered: 0,
    customRuleTriggers: 0,
    itemBreakdown: Object.entries(itemUseCounts).map(([name, count]) => ({ name, count })),
    damageBySource: Object.entries(dmgSourceMap)
      .map(([name, v]) => ({ name, damage: Math.round(v.damage), type: v.type }))
      .sort((a, b) => b.damage - a.damage),
    timeline,
    logs,
    recommendation,
  };
}
