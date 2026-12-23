import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import {
  ABILITY_TYPES,
  BattleItem,
  BOSS_TIERS,
  BossProfile,
  DEFAULT_FORMULA_CONFIG,
  DEFAULT_MECHANICS_CONFIG,
  DEFAULT_PLAYER_CONFIG,
  EFFECT_STATS,
  ELEMENT_TYPES,
  FormulaConfig,
  GAME_GENRES,
  GameGenre,
  ITEM_CATEGORIES,
  MechanicsConfig,
  MitigationModel,
  PlayerAbility,
  PlayerConfig,
  WEAKNESS_TYPES,
} from '../types/game';
import { MECHANICS_PRESETS } from '../lib/mechanicsPresets';

interface AddGameWizardProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    name: string;
    genre: GameGenre;
    description: string;
    playerConfig: PlayerConfig;
    formulaConfig: FormulaConfig;
    mechanicsConfig: MechanicsConfig;
    items: Omit<BattleItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[];
    bosses: Omit<BossProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[];
    abilities: Omit<PlayerAbility, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[];
  }) => Promise<void>;
}

const STEPS = [
  'Info Game & Player',
  'Item Battle',
  'Boss & Mekanik',
  'Skill & Serangan',
  'Rumus Perhitungan',
];

export function AddGameWizard({ open, onClose, onSubmit }: AddGameWizardProps) {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [genre, setGenre] = useState<GameGenre>('Action RPG');
  const [description, setDescription] = useState('');
  const [playerConfig, setPlayerConfig] = useState<PlayerConfig>({ ...DEFAULT_PLAYER_CONFIG });
  const [formulaConfig, setFormulaConfig] = useState<FormulaConfig>({ ...DEFAULT_FORMULA_CONFIG });
  const [mechanicsConfig, setMechanicsConfig] = useState<MechanicsConfig>({
    ...DEFAULT_MECHANICS_CONFIG,
  });

  const [items, setItems] = useState<
    Omit<BattleItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[]
  >([
    {
      name: 'Potion HP Dasar',
      category: 'Heal',
      effectStat: 'HP%',
      effectValue: 30,
      durationSec: 0,
      cooldownSec: 12,
      maxPerBattle: 3,
      cost: 100,
      notes: 'Pemulihan HP saat pertarungan.',
    },
  ]);

  const [bosses, setBosses] = useState<
    Omit<BossProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[]
  >([
    {
      name: 'Boss Pertama',
      tier: 'Main Boss',
      level: 20,
      maxHp: 45000,
      atk: 450,
      def: 160,
      element: 'Fisik',
      weakness: 'Api',
      attackIntervalSec: 2,
      enrageTimeSec: 120,
      enrageAtkMultiplier: 1.7,
      phaseCount: 2,
      phase2ThresholdPct: 50,
      phase2AtkMultiplier: 1.25,
      phase2DefMultiplier: 1.1,
      armorShield: 2000,
      notes: 'Boss utama tahap awal.',
    },
  ]);

  const [abilities, setAbilities] = useState<
    Omit<PlayerAbility, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[]
  >([
    {
      name: 'Serangan Dasar',
      type: 'Serangan Dasar',
      element: 'Fisik',
      damageMultiplierPct: 100,
      flatDamage: 0,
      hitCount: 1,
      cooldownSec: 1,
      castTimeSec: 0.7,
      energyCost: 0,
      energyGain: 10,
      healPct: 0,
      shieldPct: 0,
      buffAtkPct: 0,
      buffDefPct: 0,
      buffDurationSec: 0,
      canCrit: true,
      ignoreDefPct: 0,
      notes: 'Serangan utama pembangun energi.',
    },
    {
      name: 'Skill Utama',
      type: 'Skill',
      element: 'Api',
      damageMultiplierPct: 220,
      flatDamage: 80,
      hitCount: 1,
      cooldownSec: 6,
      castTimeSec: 0.8,
      energyCost: 15,
      energyGain: 5,
      healPct: 0,
      shieldPct: 0,
      buffAtkPct: 0,
      buffDefPct: 0,
      buffDurationSec: 0,
      canCrit: true,
      ignoreDefPct: 10,
      notes: 'Skill burst cooldown menengah.',
    },
    {
      name: 'Ultimate',
      type: 'Ultimate',
      element: 'Api',
      damageMultiplierPct: 450,
      flatDamage: 250,
      hitCount: 2,
      cooldownSec: 20,
      castTimeSec: 1.2,
      energyCost: 80,
      energyGain: 0,
      healPct: 0,
      shieldPct: 0,
      buffAtkPct: 15,
      buffDefPct: 0,
      buffDurationSec: 6,
      canCrit: true,
      ignoreDefPct: 25,
      notes: 'Serangan pamungkas berenergi penuh.',
    },
  ]);

  if (!open) return null;

  const handleSave = async () => {
    if (!name.trim()) {
      setStep(0);
      setError('Nama game wajib diisi.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        genre,
        description: description.trim(),
        playerConfig,
        formulaConfig,
        mechanicsConfig,
        items: items.filter((i) => i.name.trim().length > 0),
        bosses: bosses.filter((b) => b.name.trim().length > 0),
        abilities: abilities.filter((a) => a.name.trim().length > 0),
      });
      setName('');
      setDescription('');
      setStep(0);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan game.');
    } finally {
      setSaving(false);
    }
  };

  const nextStep = () => {
    if (step === 0 && !name.trim()) {
      setError('Isi nama game terlebih dahulu untuk melanjutkan.');
      return;
    }
    setError(null);
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[90vh] bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 font-display">
              Tambah Game Baru
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Langkah {step + 1} dari {STEPS.length} · {STEPS[step]}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            aria-label="Tutup dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Stepper bar */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 overflow-x-auto">
          <div className="flex items-center gap-1 min-w-max">
            {STEPS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  if (idx > 0 && !name.trim()) {
                    setError('Isi nama game terlebih dahulu.');
                    return;
                  }
                  setError(null);
                  setStep(idx);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  idx === step
                    ? 'bg-white text-blue-700 border border-slate-200'
                    : idx < step
                    ? 'text-slate-700 hover:bg-slate-100'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                {idx + 1}. {label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="px-4 py-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}

          {step === 0 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700">Nama Game *</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Pendekar Langit"
                    maxLength={80}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700">Genre</span>
                  <select
                    value={genre}
                    onChange={(e) => setGenre(e.target.value as GameGenre)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  >
                    {GAME_GENRES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-slate-700 block">
                  Sistem / Mekanik Pertarungan
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {MECHANICS_PRESETS.filter((p) => p.id !== 'custom').map((preset) => {
                    const active = mechanicsConfig.presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setMechanicsConfig({
                            ...preset.config,
                            customRules: preset.config.customRules.map((r) => ({ ...r })),
                          });
                          if (preset.config.combatMode === 'turn_based' && genre === 'Action RPG') {
                            setGenre('Turn-Based RPG');
                          }
                        }}
                        className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-50/70 border-blue-600'
                            : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <p
                          className={`text-xs font-semibold ${
                            active ? 'text-blue-800' : 'text-slate-900'
                          }`}
                        >
                          {preset.name}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{preset.reference}</p>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500">
                  Semua aturan (Press Turn, Baton Pass, AP, QTE, Parry, Stagger, atau aturan kustom
                  buatan sendiri) dapat diubah kapan saja di menu <strong>Mekanik Game</strong>.
                </p>
              </div>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700">
                  Deskripsi & Fokus Balancing
                </span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  maxLength={400}
                  placeholder="Jelaskan ritme pertarungan, batas item, atau target kesulitan boss..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </label>

              <div className="pt-4 border-t border-slate-200 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  Statistik Dasar Player (Baseline Perhitungan)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <NumField
                    label="Level Uji"
                    value={playerConfig.level}
                    onChange={(v) => setPlayerConfig({ ...playerConfig, level: v })}
                  />
                  <NumField
                    label="HP Dasar"
                    value={playerConfig.baseHp}
                    onChange={(v) => setPlayerConfig({ ...playerConfig, baseHp: v })}
                  />
                  <NumField
                    label="ATK Dasar"
                    value={playerConfig.baseAtk}
                    onChange={(v) => setPlayerConfig({ ...playerConfig, baseAtk: v })}
                  />
                  <NumField
                    label="DEF Dasar"
                    value={playerConfig.baseDef}
                    onChange={(v) => setPlayerConfig({ ...playerConfig, baseDef: v })}
                  />
                  <NumField
                    label="Crit Rate (%)"
                    value={playerConfig.critRate}
                    onChange={(v) => setPlayerConfig({ ...playerConfig, critRate: v })}
                  />
                  <NumField
                    label="Crit DMG (%)"
                    value={playerConfig.critDamage}
                    onChange={(v) => setPlayerConfig({ ...playerConfig, critDamage: v })}
                  />
                  <NumField
                    label="Max Energi"
                    value={playerConfig.baseEnergy}
                    onChange={(v) => setPlayerConfig({ ...playerConfig, baseEnergy: v })}
                  />
                  <NumField
                    label="Slot Item Battle"
                    value={playerConfig.maxItemSlots}
                    onChange={(v) => setPlayerConfig({ ...playerConfig, maxItemSlots: v })}
                  />
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-600">
                  Tuliskan item apa saja yang bisa dipakai player selama battle.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setItems((prev) => [
                      ...prev,
                      {
                        name: '',
                        category: 'Heal',
                        effectStat: 'HP%',
                        effectValue: 25,
                        durationSec: 0,
                        cooldownSec: 15,
                        maxPerBattle: 2,
                        cost: 150,
                        notes: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Item
                </button>
              </div>
              <div className="space-y-3">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...item, name: e.target.value };
                          setItems(next);
                        }}
                        placeholder="Nama item (mis: Ramuan Merah)"
                        className="flex-1 px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                      />
                      <button
                        type="button"
                        onClick={() => setItems(items.filter((_, i) => i !== idx))}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                        aria-label="Hapus item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                      <label className="block space-y-1">
                        <span className="text-[11px] text-slate-500">Kategori</span>
                        <select
                          value={item.category}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = {
                              ...item,
                              category: e.target.value as BattleItem['category'],
                            };
                            setItems(next);
                          }}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                        >
                          {ITEM_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[11px] text-slate-500">Efek Stat</span>
                        <select
                          value={item.effectStat}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = {
                              ...item,
                              effectStat: e.target.value as BattleItem['effectStat'],
                            };
                            setItems(next);
                          }}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                        >
                          {EFFECT_STATS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </label>
                      <NumField
                        compact
                        label="Nilai Efek"
                        value={item.effectValue}
                        onChange={(v) => {
                          const next = [...items];
                          next[idx] = { ...item, effectValue: v };
                          setItems(next);
                        }}
                      />
                      <NumField
                        compact
                        label="Durasi (dtk)"
                        value={item.durationSec}
                        onChange={(v) => {
                          const next = [...items];
                          next[idx] = { ...item, durationSec: v };
                          setItems(next);
                        }}
                      />
                      <NumField
                        compact
                        label="CD (dtk)"
                        value={item.cooldownSec}
                        onChange={(v) => {
                          const next = [...items];
                          next[idx] = { ...item, cooldownSec: v };
                          setItems(next);
                        }}
                      />
                      <NumField
                        compact
                        label="Max/Battle"
                        value={item.maxPerBattle}
                        onChange={(v) => {
                          const next = [...items];
                          next[idx] = { ...item, maxPerBattle: v };
                          setItems(next);
                        }}
                      />
                    </div>
                  </div>
                ))}
                {items.length === 0 && (
                  <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-300 rounded-lg">
                    Belum ada item. Anda bisa menambahkan nanti di menu Item Battle.
                  </p>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-600">
                  Masukkan daftar boss beserta stat dasar, kelemahan elemen, dan mekanik fase.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setBosses((prev) => [
                      ...prev,
                      {
                        name: '',
                        tier: 'Main Boss',
                        level: 25,
                        maxHp: 55000,
                        atk: 480,
                        def: 180,
                        element: 'Api',
                        weakness: 'Air',
                        attackIntervalSec: 2,
                        enrageTimeSec: 120,
                        enrageAtkMultiplier: 1.8,
                        phaseCount: 2,
                        phase2ThresholdPct: 50,
                        phase2AtkMultiplier: 1.3,
                        phase2DefMultiplier: 1.1,
                        armorShield: 0,
                        notes: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Boss
                </button>
              </div>
              <div className="space-y-3">
                {bosses.map((boss, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <input
                        type="text"
                        value={boss.name}
                        onChange={(e) => {
                          const next = [...bosses];
                          next[idx] = { ...boss, name: e.target.value };
                          setBosses(next);
                        }}
                        placeholder="Nama boss (mis: Naga Abu)"
                        className="flex-1 px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                      />
                      <select
                        value={boss.tier}
                        onChange={(e) => {
                          const next = [...bosses];
                          next[idx] = {
                            ...boss,
                            tier: e.target.value as BossProfile['tier'],
                          };
                          setBosses(next);
                        }}
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                      >
                        {BOSS_TIERS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setBosses(bosses.filter((_, i) => i !== idx))}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                        aria-label="Hapus boss"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                      <NumField
                        compact
                        label="HP"
                        value={boss.maxHp}
                        onChange={(v) => {
                          const next = [...bosses];
                          next[idx] = { ...boss, maxHp: v };
                          setBosses(next);
                        }}
                      />
                      <NumField
                        compact
                        label="ATK"
                        value={boss.atk}
                        onChange={(v) => {
                          const next = [...bosses];
                          next[idx] = { ...boss, atk: v };
                          setBosses(next);
                        }}
                      />
                      <NumField
                        compact
                        label="DEF"
                        value={boss.def}
                        onChange={(v) => {
                          const next = [...bosses];
                          next[idx] = { ...boss, def: v };
                          setBosses(next);
                        }}
                      />
                      <NumField
                        compact
                        label="Interval (dtk)"
                        value={boss.attackIntervalSec}
                        onChange={(v) => {
                          const next = [...bosses];
                          next[idx] = { ...boss, attackIntervalSec: v };
                          setBosses(next);
                        }}
                      />
                      <label className="block space-y-1">
                        <span className="text-[11px] text-slate-500">Elemen</span>
                        <select
                          value={boss.element}
                          onChange={(e) => {
                            const next = [...bosses];
                            next[idx] = {
                              ...boss,
                              element: e.target.value as BossProfile['element'],
                            };
                            setBosses(next);
                          }}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                        >
                          {ELEMENT_TYPES.map((el) => (
                            <option key={el} value={el}>
                              {el}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[11px] text-slate-500">Kelemahan</span>
                        <select
                          value={boss.weakness}
                          onChange={(e) => {
                            const next = [...bosses];
                            next[idx] = {
                              ...boss,
                              weakness: e.target.value as BossProfile['weakness'],
                            };
                            setBosses(next);
                          }}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                        >
                          {WEAKNESS_TYPES.map((el) => (
                            <option key={el} value={el}>
                              {el}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-600">
                  Daftarkan serangan dasar, skill, ultimate, pasif, dan mekanik lain dari player.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setAbilities((prev) => [
                      ...prev,
                      {
                        name: '',
                        type: 'Skill',
                        element: 'Fisik',
                        damageMultiplierPct: 180,
                        flatDamage: 0,
                        hitCount: 1,
                        cooldownSec: 8,
                        castTimeSec: 0.7,
                        energyCost: 15,
                        energyGain: 0,
                        healPct: 0,
                        shieldPct: 0,
                        buffAtkPct: 0,
                        buffDefPct: 0,
                        buffDurationSec: 0,
                        canCrit: true,
                        ignoreDefPct: 0,
                        notes: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Skill / Serangan
                </button>
              </div>
              <div className="space-y-3">
                {abilities.map((ab, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <input
                        type="text"
                        value={ab.name}
                        onChange={(e) => {
                          const next = [...abilities];
                          next[idx] = { ...ab, name: e.target.value };
                          setAbilities(next);
                        }}
                        placeholder="Nama skill / ultimate / serangan"
                        className="flex-1 px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                      />
                      <select
                        value={ab.type}
                        onChange={(e) => {
                          const next = [...abilities];
                          next[idx] = {
                            ...ab,
                            type: e.target.value as PlayerAbility['type'],
                          };
                          setAbilities(next);
                        }}
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                      >
                        {ABILITY_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setAbilities(abilities.filter((_, i) => i !== idx))}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                        aria-label="Hapus kemampuan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                      <NumField
                        compact
                        label="Mult (% ATK)"
                        value={ab.damageMultiplierPct}
                        onChange={(v) => {
                          const next = [...abilities];
                          next[idx] = { ...ab, damageMultiplierPct: v };
                          setAbilities(next);
                        }}
                      />
                      <NumField
                        compact
                        label="Hit Count"
                        value={ab.hitCount}
                        onChange={(v) => {
                          const next = [...abilities];
                          next[idx] = { ...ab, hitCount: v };
                          setAbilities(next);
                        }}
                      />
                      <NumField
                        compact
                        label="CD (dtk)"
                        value={ab.cooldownSec}
                        onChange={(v) => {
                          const next = [...abilities];
                          next[idx] = { ...ab, cooldownSec: v };
                          setAbilities(next);
                        }}
                      />
                      <NumField
                        compact
                        label="Biaya Energi"
                        value={ab.energyCost}
                        onChange={(v) => {
                          const next = [...abilities];
                          next[idx] = { ...ab, energyCost: v };
                          setAbilities(next);
                        }}
                      />
                      <NumField
                        compact
                        label="Ignore DEF%"
                        value={ab.ignoreDefPct}
                        onChange={(v) => {
                          const next = [...abilities];
                          next[idx] = { ...ab, ignoreDefPct: v };
                          setAbilities(next);
                        }}
                      />
                      <label className="block space-y-1">
                        <span className="text-[11px] text-slate-500">Elemen</span>
                        <select
                          value={ab.element}
                          onChange={(e) => {
                            const next = [...abilities];
                            next[idx] = {
                              ...ab,
                              element: e.target.value as PlayerAbility['element'],
                            };
                            setAbilities(next);
                          }}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                        >
                          {ELEMENT_TYPES.map((el) => (
                            <option key={el} value={el}>
                              {el}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700">Model Mitigasi DEF</span>
                  <select
                    value={formulaConfig.mitigationModel}
                    onChange={(e) =>
                      setFormulaConfig({
                        ...formulaConfig,
                        mitigationModel: e.target.value as MitigationModel,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="percentage">Persentase — K / (DEF + K)</option>
                    <option value="flat_subtract">Pengurangan Datar — ATK - 0.75 * DEF</option>
                    <option value="hybrid">Hybrid — Pengurangan + Persentase</option>
                    <option value="custom">Rumus Kustom (Atur Sendiri)</option>
                  </select>
                </label>
                <NumField
                  label="Konstanta Armor (K)"
                  value={formulaConfig.defenseConstantK}
                  onChange={(v) => setFormulaConfig({ ...formulaConfig, defenseConstantK: v })}
                />
              </div>

              {formulaConfig.mitigationModel === 'custom' && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700">Rumus Damage Kustom</span>
                  <input
                    type="text"
                    value={formulaConfig.customDamageFormula}
                    onChange={(e) =>
                      setFormulaConfig({ ...formulaConfig, customDamageFormula: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                  <span className="text-[11px] text-slate-500">
                    Variabel tersedia: ATK, DEF, MULT, FLAT, K, HP, LEVEL, CRIT, ELEM, IGN_DEF
                  </span>
                </label>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200">
                <NumField
                  label="Target TTK Min (dtk)"
                  value={formulaConfig.targetTtkMinSec}
                  onChange={(v) => setFormulaConfig({ ...formulaConfig, targetTtkMinSec: v })}
                />
                <NumField
                  label="Target TTK Max (dtk)"
                  value={formulaConfig.targetTtkMaxSec}
                  onChange={(v) => setFormulaConfig({ ...formulaConfig, targetTtkMaxSec: v })}
                />
                <NumField
                  label="Bonus Kelemahan (%)"
                  value={formulaConfig.elementalWeaknessBonus}
                  onChange={(v) =>
                    setFormulaConfig({ ...formulaConfig, elementalWeaknessBonus: v })
                  }
                />
                <NumField
                  label="Diminishing Item (%)"
                  value={formulaConfig.itemDiminishingReturn}
                  onChange={(v) =>
                    setFormulaConfig({ ...formulaConfig, itemDiminishingReturn: v })
                  }
                />
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>
                  Game: <strong className="text-slate-900">{name || '-'}</strong>
                </span>
                <span>·</span>
                <span>
                  Item: <strong className="text-slate-900 tabular-nums">{items.length}</strong>
                </span>
                <span>·</span>
                <span>
                  Boss: <strong className="text-slate-900 tabular-nums">{bosses.length}</strong>
                </span>
                <span>·</span>
                <span>
                  Kemampuan Player:{' '}
                  <strong className="text-slate-900 tabular-nums">{abilities.length}</strong>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-t border-slate-200">
          <button
            type="button"
            disabled={step === 0 || saving}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Kembali
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Batal
            </button>
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={nextStep}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
              >
                Lanjut <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Game & Mulai Balancing'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function NumField({
  label,
  value,
  onChange,
  compact = false,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
  compact?: boolean;
}) {
  return (
    <label className="block space-y-1">
      <span className={compact ? 'text-[11px] text-slate-500' : 'text-xs font-medium text-slate-700'}>
        {label}
      </span>
      <input
        type="number"
        step="any"
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        className={`w-full bg-white border border-slate-300 font-mono tabular-nums focus:outline-none focus:border-blue-600 ${
          compact ? 'px-2 py-1.5 text-xs rounded-md' : 'px-3 py-2 text-sm rounded-lg'
        }`}
      />
    </label>
  );
}
