import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  generateSafeId,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  BattleItem,
  BossProfile,
  clampNum,
  CustomMechanicRule,
  DEFAULT_FORMULA_CONFIG,
  DEFAULT_MECHANICS_CONFIG,
  DEFAULT_PLAYER_CONFIG,
  FormulaConfig,
  GameProject,
  MechanicsConfig,
  PlayerAbility,
  PlayerConfig,
  SimulationSnapshot,
  trimStr,
} from '../types/game';
import {
  SAMPLE_ABILITIES,
  SAMPLE_BOSSES,
  SAMPLE_GAME,
  SAMPLE_ITEMS,
} from './sampleData';

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Silakan masuk dengan Google terlebih dahulu.');
  return uid;
}

export function sanitizePlayerConfig(cfg: PlayerConfig): PlayerConfig {
  return {
    level: clampNum(Math.round(cfg.level), 1, 999, DEFAULT_PLAYER_CONFIG.level),
    baseHp: clampNum(Math.round(cfg.baseHp), 1, 100000000, DEFAULT_PLAYER_CONFIG.baseHp),
    baseAtk: clampNum(Math.round(cfg.baseAtk), 1, 10000000, DEFAULT_PLAYER_CONFIG.baseAtk),
    baseDef: clampNum(Math.round(cfg.baseDef), 0, 10000000, DEFAULT_PLAYER_CONFIG.baseDef),
    baseSpd: clampNum(Math.round(cfg.baseSpd), 1, 10000, DEFAULT_PLAYER_CONFIG.baseSpd),
    baseEnergy: clampNum(Math.round(cfg.baseEnergy), 0, 10000, DEFAULT_PLAYER_CONFIG.baseEnergy),
    energyRegen: clampNum(cfg.energyRegen, 0, 1000, DEFAULT_PLAYER_CONFIG.energyRegen),
    critRate: clampNum(cfg.critRate, 0, 100, DEFAULT_PLAYER_CONFIG.critRate),
    critDamage: clampNum(cfg.critDamage, 100, 1000, DEFAULT_PLAYER_CONFIG.critDamage),
    hpPerLevel: clampNum(cfg.hpPerLevel, 0, 1000000, DEFAULT_PLAYER_CONFIG.hpPerLevel),
    atkPerLevel: clampNum(cfg.atkPerLevel, 0, 100000, DEFAULT_PLAYER_CONFIG.atkPerLevel),
    defPerLevel: clampNum(cfg.defPerLevel, 0, 100000, DEFAULT_PLAYER_CONFIG.defPerLevel),
    maxItemSlots: clampNum(Math.round(cfg.maxItemSlots), 0, 30, DEFAULT_PLAYER_CONFIG.maxItemSlots),
  };
}

export function sanitizeFormulaConfig(cfg: FormulaConfig): FormulaConfig {
  const minTtk = clampNum(cfg.targetTtkMinSec, 1, 3600, DEFAULT_FORMULA_CONFIG.targetTtkMinSec);
  const maxTtk = clampNum(cfg.targetTtkMaxSec, Math.max(1, minTtk), 7200, DEFAULT_FORMULA_CONFIG.targetTtkMaxSec);
  return {
    mitigationModel: cfg.mitigationModel,
    defenseConstantK: clampNum(cfg.defenseConstantK, 1, 100000, DEFAULT_FORMULA_CONFIG.defenseConstantK),
    minDamagePercent: clampNum(cfg.minDamagePercent, 0, 100, DEFAULT_FORMULA_CONFIG.minDamagePercent),
    critFormulaMode: cfg.critFormulaMode,
    elementalWeaknessBonus: clampNum(cfg.elementalWeaknessBonus, 0, 500, DEFAULT_FORMULA_CONFIG.elementalWeaknessBonus),
    elementalResistPenalty: clampNum(cfg.elementalResistPenalty, 0, 95, DEFAULT_FORMULA_CONFIG.elementalResistPenalty),
    customDamageFormula:
      trimStr(cfg.customDamageFormula, 240) || DEFAULT_FORMULA_CONFIG.customDamageFormula,
    customHealFormula:
      trimStr(cfg.customHealFormula, 240) || DEFAULT_FORMULA_CONFIG.customHealFormula,
    itemDiminishingReturn: clampNum(cfg.itemDiminishingReturn, 0, 90, DEFAULT_FORMULA_CONFIG.itemDiminishingReturn),
    targetTtkMinSec: minTtk,
    targetTtkMaxSec: maxTtk,
    targetPlayerSurvivalMinSec: clampNum(
      cfg.targetPlayerSurvivalMinSec,
      1,
      3600,
      DEFAULT_FORMULA_CONFIG.targetPlayerSurvivalMinSec
    ),
    notes: trimStr(cfg.notes, 500),
  };
}

export function sanitizeMechanicsConfig(raw?: Partial<MechanicsConfig> | null): MechanicsConfig {
  const cfg = { ...DEFAULT_MECHANICS_CONFIG, ...(raw ?? {}) };
  const cleanRules: CustomMechanicRule[] = Array.isArray(cfg.customRules)
    ? cfg.customRules.slice(0, 20).map((r, idx) => ({
        id: trimStr(r.id || `rule_${idx + 1}`, 48) || `rule_${idx + 1}`,
        name: trimStr(r.name, 50) || 'Aturan Kustom',
        enabled: Boolean(r.enabled),
        trigger: r.trigger,
        triggerValue: clampNum(r.triggerValue, 0, 999, 1),
        effectType: r.effectType,
        effectValue: clampNum(r.effectValue, -10000, 10000, 10),
        description: trimStr(r.description, 200),
      }))
    : [];
  return {
    presetId: cfg.presetId,
    combatMode: cfg.combatMode,
    resourceMode: cfg.resourceMode,
    resourceLabel: trimStr(cfg.resourceLabel, 24) || 'Energi',
    startingResourcePct: clampNum(cfg.startingResourcePct, 0, 100, 40),
    resourceGainPerTurn: clampNum(cfg.resourceGainPerTurn, 0, 1000, 12),
    baseTurnsPerRound: clampNum(Math.round(cfg.baseTurnsPerRound), 1, 8, 2),
    extraTurnOnWeakness: Boolean(cfg.extraTurnOnWeakness),
    extraTurnOnCrit: Boolean(cfg.extraTurnOnCrit),
    resistTurnPenalty: Boolean(cfg.resistTurnPenalty),
    maxBonusTurnsPerRound: clampNum(Math.round(cfg.maxBonusTurnsPerRound), 0, 8, 2),
    batonPassEnabled: Boolean(cfg.batonPassEnabled),
    batonPassDamageStepPct: clampNum(cfg.batonPassDamageStepPct, 0, 200, 25),
    qteEnabled: Boolean(cfg.qteEnabled),
    qteSuccessRatePct: clampNum(cfg.qteSuccessRatePct, 0, 100, 75),
    qteBonusDamagePct: clampNum(cfg.qteBonusDamagePct, 0, 300, 25),
    reactiveDefenseMode: cfg.reactiveDefenseMode,
    parrySuccessRatePct: clampNum(cfg.parrySuccessRatePct, 0, 100, 50),
    dodgeSuccessRatePct: clampNum(cfg.dodgeSuccessRatePct, 0, 100, 30),
    parryDamageReductionPct: clampNum(cfg.parryDamageReductionPct, 0, 100, 100),
    parryCounterMultiplierPct: clampNum(cfg.parryCounterMultiplierPct, 0, 1000, 160),
    parryResourceGain: clampNum(cfg.parryResourceGain, 0, 500, 15),
    staggerEnabled: Boolean(cfg.staggerEnabled),
    staggerGaugeMax: clampNum(cfg.staggerGaugeMax, 10, 10000, 100),
    staggerPerHit: clampNum(cfg.staggerPerHit, 0, 1000, 18),
    staggerWeaknessBonus: clampNum(cfg.staggerWeaknessBonus, 0, 1000, 22),
    staggerDamageMultiplierPct: clampNum(cfg.staggerDamageMultiplierPct, 100, 500, 150),
    staggerSkipTurns: clampNum(Math.round(cfg.staggerSkipTurns), 0, 5, 1),
    finisherEnabled: Boolean(cfg.finisherEnabled),
    finisherName: trimStr(cfg.finisherName, 50) || 'Serangan Penutup',
    finisherMultiplierPct: clampNum(cfg.finisherMultiplierPct, 50, 2000, 320),
    itemConsumesTurn: Boolean(cfg.itemConsumesTurn),
    customRules: cleanRules,
  };
}

function sanitizeItemPayload(
  raw: Omit<BattleItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
) {
  return {
    name: trimStr(raw.name, 60) || 'Item Tanpa Nama',
    category: raw.category,
    effectStat: raw.effectStat,
    effectValue: clampNum(raw.effectValue, -10000000, 10000000, 0),
    durationSec: clampNum(raw.durationSec, 0, 3600, 0),
    cooldownSec: clampNum(raw.cooldownSec, 0, 3600, 0),
    maxPerBattle: clampNum(Math.round(raw.maxPerBattle), 0, 999, 1),
    cost: clampNum(Math.round(raw.cost), 0, 100000000, 0),
    notes: trimStr(raw.notes, 300),
  };
}

function sanitizeBossPayload(
  raw: Omit<BossProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
) {
  return {
    name: trimStr(raw.name, 60) || 'Boss Tanpa Nama',
    tier: raw.tier,
    level: clampNum(Math.round(raw.level), 1, 999, 1),
    maxHp: clampNum(Math.round(raw.maxHp), 1, 1000000000, 1000),
    atk: clampNum(Math.round(raw.atk), 0, 10000000, 100),
    def: clampNum(Math.round(raw.def), 0, 10000000, 50),
    element: raw.element,
    weakness: raw.weakness,
    attackIntervalSec: clampNum(raw.attackIntervalSec, 0.2, 60, 2),
    enrageTimeSec: clampNum(raw.enrageTimeSec, 0, 3600, 120),
    enrageAtkMultiplier: clampNum(raw.enrageAtkMultiplier, 1, 20, 1.5),
    phaseCount: clampNum(Math.round(raw.phaseCount), 1, 5, 1),
    phase2ThresholdPct: clampNum(raw.phase2ThresholdPct, 0, 100, 50),
    phase2AtkMultiplier: clampNum(raw.phase2AtkMultiplier, 0.1, 10, 1.25),
    phase2DefMultiplier: clampNum(raw.phase2DefMultiplier, 0.1, 10, 1.1),
    armorShield: clampNum(Math.round(raw.armorShield), 0, 100000000, 0),
    notes: trimStr(raw.notes, 400),
  };
}

function sanitizeAbilityPayload(
  raw: Omit<PlayerAbility, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
) {
  return {
    name: trimStr(raw.name, 60) || 'Kemampuan Baru',
    type: raw.type,
    element: raw.element,
    damageMultiplierPct: clampNum(raw.damageMultiplierPct, 0, 10000, 0),
    flatDamage: clampNum(Math.round(raw.flatDamage), 0, 10000000, 0),
    hitCount: clampNum(Math.round(raw.hitCount), 1, 50, 1),
    cooldownSec: clampNum(raw.cooldownSec, 0, 600, 1),
    castTimeSec: clampNum(raw.castTimeSec, 0, 30, 0.5),
    energyCost: clampNum(raw.energyCost, 0, 10000, 0),
    energyGain: clampNum(raw.energyGain, 0, 10000, 0),
    healPct: clampNum(raw.healPct, 0, 500, 0),
    shieldPct: clampNum(raw.shieldPct, 0, 500, 0),
    buffAtkPct: clampNum(raw.buffAtkPct, 0, 500, 0),
    buffDefPct: clampNum(raw.buffDefPct, 0, 500, 0),
    buffDurationSec: clampNum(raw.buffDurationSec, 0, 300, 0),
    canCrit: Boolean(raw.canCrit),
    ignoreDefPct: clampNum(raw.ignoreDefPct, 0, 100, 0),
    notes: trimStr(raw.notes, 400),
  };
}

export async function fetchUserGames(): Promise<GameProject[]> {
  const uid = requireUid();
  try {
    const q = query(collection(db, 'games'), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GameProject, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'games');
  }
}

export async function fetchGameBundle(gameId: string): Promise<{
  items: BattleItem[];
  bosses: BossProfile[];
  abilities: PlayerAbility[];
  simulations: SimulationSnapshot[];
}> {
  const uid = requireUid();
  const base = `games/${gameId}`;
  try {
    const [itemsSnap, bossesSnap, abilitiesSnap, simsSnap] = await Promise.all([
      getDocs(query(collection(db, `${base}/items`), where('ownerId', '==', uid), limit(80))),
      getDocs(query(collection(db, `${base}/bosses`), where('ownerId', '==', uid), limit(50))),
      getDocs(query(collection(db, `${base}/abilities`), where('ownerId', '==', uid), limit(100))),
      getDocs(query(collection(db, `${base}/simulations`), where('ownerId', '==', uid), limit(30))),
    ]);
    const toMillis = (val: unknown): number => {
      if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
        return (val as { toMillis: () => number }).toMillis();
      }
      return 0;
    };
    return {
      items: itemsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BattleItem, 'id'>) })),
      bosses: bossesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BossProfile, 'id'>) })),
      abilities: abilitiesSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PlayerAbility, 'id'>),
      })),
      simulations: simsSnap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SimulationSnapshot, 'id'>),
        }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, base);
  }
}

export async function createFullGameProject(input: {
  name: string;
  genre: GameProject['genre'];
  description: string;
  playerConfig: PlayerConfig;
  formulaConfig: FormulaConfig;
  mechanicsConfig?: MechanicsConfig;
  items: Omit<BattleItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[];
  bosses: Omit<BossProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[];
  abilities: Omit<PlayerAbility, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[];
}): Promise<string> {
  const uid = requireUid();
  const gameId = generateSafeId('game');
  try {
    await setDoc(doc(db, 'games', gameId), {
      ownerId: uid,
      name: trimStr(input.name, 80) || 'Game Baru',
      genre: input.genre,
      description: trimStr(input.description, 400),
      playerConfig: sanitizePlayerConfig(input.playerConfig),
      formulaConfig: sanitizeFormulaConfig(input.formulaConfig),
      mechanicsConfig: sanitizeMechanicsConfig(input.mechanicsConfig),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const childWrites: Array<{ path: string; id: string; data: Record<string, unknown> }> = [];

    for (const raw of input.items.slice(0, 40)) {
      childWrites.push({
        path: `games/${gameId}/items`,
        id: generateSafeId('item'),
        data: {
          ownerId: uid,
          ...sanitizeItemPayload(raw),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }

    for (const raw of input.bosses.slice(0, 25)) {
      childWrites.push({
        path: `games/${gameId}/bosses`,
        id: generateSafeId('boss'),
        data: {
          ownerId: uid,
          ...sanitizeBossPayload(raw),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }

    for (const raw of input.abilities.slice(0, 50)) {
      childWrites.push({
        path: `games/${gameId}/abilities`,
        id: generateSafeId('ab'),
        data: {
          ownerId: uid,
          ...sanitizeAbilityPayload(raw),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }

    // Commit in chunks of 10 to stay well under Firestore Security Rules lookup limits per batch
    for (let i = 0; i < childWrites.length; i += 10) {
      const batch = writeBatch(db);
      for (const entry of childWrites.slice(i, i + 10)) {
        batch.set(doc(db, entry.path, entry.id), entry.data);
      }
      await batch.commit();
    }

    return gameId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `games/${gameId}`);
  }
}

export async function createSampleGame(): Promise<string> {
  return createFullGameProject({
    ...SAMPLE_GAME,
    items: SAMPLE_ITEMS,
    bosses: SAMPLE_BOSSES,
    abilities: SAMPLE_ABILITIES,
  });
}

export async function updateGameProject(
  gameId: string,
  patch: Partial<
    Pick<
      GameProject,
      'name' | 'genre' | 'description' | 'playerConfig' | 'formulaConfig' | 'mechanicsConfig'
    >
  >
): Promise<void> {
  const path = `games/${gameId}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.name !== undefined) clean.name = trimStr(patch.name, 80) || 'Game Baru';
    if (patch.genre !== undefined) clean.genre = patch.genre;
    if (patch.description !== undefined) clean.description = trimStr(patch.description, 400);
    if (patch.playerConfig !== undefined) clean.playerConfig = sanitizePlayerConfig(patch.playerConfig);
    if (patch.formulaConfig !== undefined) clean.formulaConfig = sanitizeFormulaConfig(patch.formulaConfig);
    if (patch.mechanicsConfig !== undefined)
      clean.mechanicsConfig = sanitizeMechanicsConfig(patch.mechanicsConfig);
    await updateDoc(doc(db, 'games', gameId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGameProject(gameId: string): Promise<void> {
  const uid = requireUid();
  const base = `games/${gameId}`;
  try {
    const [itemsSnap, bossesSnap, abilitiesSnap, simsSnap] = await Promise.all([
      getDocs(query(collection(db, `${base}/items`), where('ownerId', '==', uid), limit(100))),
      getDocs(query(collection(db, `${base}/bosses`), where('ownerId', '==', uid), limit(100))),
      getDocs(query(collection(db, `${base}/abilities`), where('ownerId', '==', uid), limit(100))),
      getDocs(query(collection(db, `${base}/simulations`), where('ownerId', '==', uid), limit(100))),
    ]);
    const childRefs = [
      ...itemsSnap.docs.map((d) => d.ref),
      ...bossesSnap.docs.map((d) => d.ref),
      ...abilitiesSnap.docs.map((d) => d.ref),
      ...simsSnap.docs.map((d) => d.ref),
    ];
    for (let i = 0; i < childRefs.length; i += 10) {
      const batch = writeBatch(db);
      for (const ref of childRefs.slice(i, i + 10)) {
        batch.delete(ref);
      }
      await batch.commit();
    }
    await deleteDoc(doc(db, 'games', gameId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, base);
  }
}

// CRUD Items
export async function saveItem(
  gameId: string,
  raw: Omit<BattleItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const uid = requireUid();
  const id = existingId || generateSafeId('item');
  const path = `games/${gameId}/items/${id}`;
  try {
    const clean = sanitizeItemPayload(raw);
    if (existingId) {
      await updateDoc(doc(db, `games/${gameId}/items`, id), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, `games/${gameId}/items`, id), {
        ownerId: uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeItem(gameId: string, itemId: string): Promise<void> {
  const path = `games/${gameId}/items/${itemId}`;
  try {
    await deleteDoc(doc(db, `games/${gameId}/items`, itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// CRUD Bosses
export async function saveBoss(
  gameId: string,
  raw: Omit<BossProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const uid = requireUid();
  const id = existingId || generateSafeId('boss');
  const path = `games/${gameId}/bosses/${id}`;
  try {
    const clean = sanitizeBossPayload(raw);
    if (existingId) {
      await updateDoc(doc(db, `games/${gameId}/bosses`, id), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, `games/${gameId}/bosses`, id), {
        ownerId: uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeBoss(gameId: string, bossId: string): Promise<void> {
  const path = `games/${gameId}/bosses/${bossId}`;
  try {
    await deleteDoc(doc(db, `games/${gameId}/bosses`, bossId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// CRUD Abilities
export async function saveAbility(
  gameId: string,
  raw: Omit<PlayerAbility, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const uid = requireUid();
  const id = existingId || generateSafeId('ab');
  const path = `games/${gameId}/abilities/${id}`;
  try {
    const clean = sanitizeAbilityPayload(raw);
    if (existingId) {
      await updateDoc(doc(db, `games/${gameId}/abilities`, id), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, `games/${gameId}/abilities`, id), {
        ownerId: uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeAbility(gameId: string, abilityId: string): Promise<void> {
  const path = `games/${gameId}/abilities/${abilityId}`;
  try {
    await deleteDoc(doc(db, `games/${gameId}/abilities`, abilityId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Save & Remove Simulations
export async function saveSimulationSnapshot(
  gameId: string,
  raw: Omit<SimulationSnapshot, 'id' | 'ownerId' | 'createdAt'>
): Promise<string> {
  const uid = requireUid();
  const id = generateSafeId('sim');
  const path = `games/${gameId}/simulations/${id}`;
  try {
    await setDoc(doc(db, `games/${gameId}/simulations`, id), {
      ownerId: uid,
      bossId: raw.bossId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128),
      bossName: trimStr(raw.bossName, 60) || 'Boss',
      outcome: raw.outcome,
      durationSec: clampNum(raw.durationSec, 0, 7200, 0),
      playerHpLeftPct: clampNum(raw.playerHpLeftPct, 0, 100, 0),
      bossHpLeftPct: clampNum(raw.bossHpLeftPct, 0, 100, 0),
      totalPlayerDps: clampNum(raw.totalPlayerDps, 0, 100000000, 0),
      totalBossDps: clampNum(raw.totalBossDps, 0, 100000000, 0),
      itemsUsedCount: clampNum(Math.round(raw.itemsUsedCount), 0, 999, 0),
      formulaModel: trimStr(raw.formulaModel, 40) || 'percentage',
      summary: trimStr(raw.summary, 250),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeSimulationSnapshot(gameId: string, simId: string): Promise<void> {
  const path = `games/${gameId}/simulations/${simId}`;
  try {
    await deleteDoc(doc(db, `games/${gameId}/simulations`, simId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
