import {
  BattleItem,
  BossProfile,
  FormulaConfig,
  ItemRule,
  PlayerAbility,
  PlayerConfig,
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
  itemBreakdown: { name: string; count: number }[];
  damageBySource: { name: string; damage: number; type: string }[];
  timeline: TimelinePoint[];
  logs: BattleLogEntry[];
  recommendation: string;
}

export function runBattleSimulation(params: {
  playerConfig: PlayerConfig;
  formula: FormulaConfig;
  boss: BossProfile;
  abilities: PlayerAbility[];
  items: BattleItem[];
  itemRules: ItemRule[];
  playerLevelOverride?: number;
  maxDurationSec?: number;
}): BattleSimulationResult {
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
    itemBreakdown: Object.entries(itemUseCounts).map(([name, count]) => ({ name, count })),
    damageBySource: Object.entries(dmgSourceMap)
      .map(([name, v]) => ({ name, damage: Math.round(v.damage), type: v.type }))
      .sort((a, b) => b.damage - a.damage),
    timeline,
    logs,
    recommendation,
  };
}
