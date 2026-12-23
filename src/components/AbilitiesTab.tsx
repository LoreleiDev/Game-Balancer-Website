import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  ABILITY_TYPES,
  AbilityType,
  BossProfile,
  ELEMENT_TYPES,
  GameProject,
  PlayerAbility,
  PlayerConfig,
} from '../types/game';
import { computePlayerStats, estimateAbilityDps } from '../lib/formulaEngine';

interface AbilitiesTabProps {
  game: GameProject;
  abilities: PlayerAbility[];
  bosses: BossProfile[];
  onSavePlayerConfig: (cfg: PlayerConfig) => Promise<void>;
  onSaveAbility: (
    data: Omit<PlayerAbility, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteAbility: (id: string) => Promise<void>;
}

const EMPTY_ABILITY: Omit<PlayerAbility, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
  name: '',
  type: 'Skill',
  element: 'Fisik',
  damageMultiplierPct: 200,
  flatDamage: 0,
  hitCount: 1,
  cooldownSec: 6,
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
};

export function AbilitiesTab({
  game,
  abilities,
  bosses,
  onSavePlayerConfig,
  onSaveAbility,
  onDeleteAbility,
}: AbilitiesTabProps) {
  const [filter, setFilter] = useState<'Semua' | AbilityType>('Semua');
  const [refBossId, setRefBossId] = useState<string>(bosses[0]?.id ?? '');
  const [playerDraft, setPlayerDraft] = useState<PlayerConfig>(game.playerConfig);
  const [savingPlayer, setSavingPlayer] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [form, setForm] = useState(EMPTY_ABILITY);
  const [savingForm, setSavingForm] = useState(false);

  const refBoss = bosses.find((b) => b.id === refBossId) ?? bosses[0];
  const stats = useMemo(() => computePlayerStats(playerDraft), [playerDraft]);

  const filtered = useMemo(
    () => (filter === 'Semua' ? abilities : abilities.filter((a) => a.type === filter)),
    [abilities, filter]
  );

  const openCreate = () => {
    setEditingId(undefined);
    setForm({ ...EMPTY_ABILITY });
    setModalOpen(true);
  };

  const openEdit = (ab: PlayerAbility) => {
    setEditingId(ab.id);
    setForm({
      name: ab.name,
      type: ab.type,
      element: ab.element,
      damageMultiplierPct: ab.damageMultiplierPct,
      flatDamage: ab.flatDamage,
      hitCount: ab.hitCount,
      cooldownSec: ab.cooldownSec,
      castTimeSec: ab.castTimeSec,
      energyCost: ab.energyCost,
      energyGain: ab.energyGain,
      healPct: ab.healPct,
      shieldPct: ab.shieldPct,
      buffAtkPct: ab.buffAtkPct,
      buffDefPct: ab.buffDefPct,
      buffDurationSec: ab.buffDurationSec,
      canCrit: ab.canCrit,
      ignoreDefPct: ab.ignoreDefPct,
      notes: ab.notes,
    });
    setModalOpen(true);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSavingForm(true);
    try {
      await onSaveAbility(form, editingId);
      setModalOpen(false);
    } finally {
      setSavingForm(false);
    }
  };

  const handleSavePlayer = async () => {
    setSavingPlayer(true);
    try {
      await onSavePlayerConfig(playerDraft);
    } finally {
      setSavingPlayer(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Player Base Stats Panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Statistik Dasar Player</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Pada Lv.{stats.level}: HP {stats.maxHp.toLocaleString('id-ID')} · ATK{' '}
              {stats.atk.toLocaleString('id-ID')} · DEF {stats.def.toLocaleString('id-ID')} · Crit{' '}
              {stats.critRate}% / {stats.critDamage}%
            </p>
          </div>
          <button
            type="button"
            onClick={handleSavePlayer}
            disabled={savingPlayer}
            className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer"
          >
            {savingPlayer ? 'Menyimpan...' : 'Simpan Stat Player'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <CompactNum label="Level Uji" value={playerDraft.level} onChange={(v) => setPlayerDraft({ ...playerDraft, level: v })} />
          <CompactNum label="HP Dasar" value={playerDraft.baseHp} onChange={(v) => setPlayerDraft({ ...playerDraft, baseHp: v })} />
          <CompactNum label="HP / Level" value={playerDraft.hpPerLevel} onChange={(v) => setPlayerDraft({ ...playerDraft, hpPerLevel: v })} />
          <CompactNum label="ATK Dasar" value={playerDraft.baseAtk} onChange={(v) => setPlayerDraft({ ...playerDraft, baseAtk: v })} />
          <CompactNum label="ATK / Level" value={playerDraft.atkPerLevel} onChange={(v) => setPlayerDraft({ ...playerDraft, atkPerLevel: v })} />
          <CompactNum label="DEF Dasar" value={playerDraft.baseDef} onChange={(v) => setPlayerDraft({ ...playerDraft, baseDef: v })} />
          <CompactNum label="DEF / Level" value={playerDraft.defPerLevel} onChange={(v) => setPlayerDraft({ ...playerDraft, defPerLevel: v })} />
          <CompactNum label="Crit Rate (%)" value={playerDraft.critRate} onChange={(v) => setPlayerDraft({ ...playerDraft, critRate: v })} />
          <CompactNum label="Crit DMG (%)" value={playerDraft.critDamage} onChange={(v) => setPlayerDraft({ ...playerDraft, critDamage: v })} />
          <CompactNum label="Max Energi" value={playerDraft.baseEnergy} onChange={(v) => setPlayerDraft({ ...playerDraft, baseEnergy: v })} />
          <CompactNum label="Regen Energi/dtk" value={playerDraft.energyRegen} onChange={(v) => setPlayerDraft({ ...playerDraft, energyRegen: v })} />
          <CompactNum label="Slot Item Battle" value={playerDraft.maxItemSlots} onChange={(v) => setPlayerDraft({ ...playerDraft, maxItemSlots: v })} />
        </div>
      </div>

      {/* Abilities Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(['Semua', ...ABILITY_TYPES] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === t
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {bosses.length > 0 && (
            <select
              value={refBoss?.id ?? ''}
              onChange={(e) => setRefBossId(e.target.value)}
              className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              title="Boss referensi untuk kalkulasi damage"
            >
              {bosses.map((b) => (
                <option key={b.id} value={b.id}>
                  Uji vs {b.name} (DEF {b.def})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Kemampuan
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-600">
              Belum ada serangan, skill, atau ultimate pada kategori ini.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              Tambah Sekarang
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="text-left px-5 py-3">Nama & Tipe</th>
                  <th className="text-right px-3 py-3">Scaling</th>
                  <th className="text-right px-3 py-3">CD / Cast</th>
                  <th className="text-right px-3 py-3">Energi</th>
                  <th className="text-right px-3 py-3">Est. Damage</th>
                  <th className="text-right px-3 py-3">Est. DPS</th>
                  <th className="text-right px-3 py-3">DMG / Energi</th>
                  <th className="text-right px-5 py-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((ab) => {
                  const est = estimateAbilityDps(ab, stats, game.formulaConfig, refBoss);
                  return (
                    <tr key={ab.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-900">{ab.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {ab.type} · {ab.element}
                          {ab.ignoreDefPct > 0 ? ` · Tembus DEF ${ab.ignoreDefPct}%` : ''}
                          {ab.healPct > 0 ? ` · Heal ${ab.healPct}%` : ''}
                          {ab.shieldPct > 0 ? ` · Shield ${ab.shieldPct}%` : ''}
                          {ab.buffAtkPct > 0 ? ` · ATK +${ab.buffAtkPct}%` : ''}
                        </div>
                      </td>
                      <td className="text-right px-3 py-3.5 font-mono tabular-nums text-xs text-slate-700">
                        {ab.damageMultiplierPct}% × {ab.hitCount}
                        {ab.flatDamage > 0 ? ` +${ab.flatDamage}` : ''}
                      </td>
                      <td className="text-right px-3 py-3.5 font-mono tabular-nums text-xs text-slate-700">
                        {ab.cooldownSec}s / {ab.castTimeSec}s
                      </td>
                      <td className="text-right px-3 py-3.5 font-mono tabular-nums text-xs text-slate-700">
                        {ab.energyCost > 0 ? `-${ab.energyCost}` : ''}
                        {ab.energyGain > 0 ? ` +${ab.energyGain}` : ''}
                        {ab.energyCost === 0 && ab.energyGain === 0 ? '-' : ''}
                      </td>
                      <td className="text-right px-3 py-3.5 font-mono tabular-nums font-medium text-slate-900">
                        {est.perCastDamage > 0 ? est.perCastDamage.toLocaleString('id-ID') : '-'}
                      </td>
                      <td className="text-right px-3 py-3.5 font-mono tabular-nums text-blue-700 font-medium">
                        {est.dps > 0 ? `${est.dps.toLocaleString('id-ID')}/s` : '-'}
                      </td>
                      <td className="text-right px-3 py-3.5 font-mono tabular-nums text-xs text-slate-600">
                        {est.damagePerEnergy > 0 ? est.damagePerEnergy.toLocaleString('id-ID') : '-'}
                      </td>
                      <td className="text-right px-5 py-3.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(ab)}
                          className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                          aria-label="Edit kemampuan"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAbility(ab.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                          aria-label="Hapus kemampuan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Form */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveForm}
            className="w-full max-w-2xl max-h-[90vh] bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-semibold text-slate-900">
                {editingId ? 'Edit Kemampuan Player' : 'Tambah Kemampuan Player'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="sm:col-span-1 block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Nama *</span>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Tipe</span>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as AbilityType })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {ABILITY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Elemen</span>
                  <select
                    value={form.element}
                    onChange={(e) =>
                      setForm({ ...form, element: e.target.value as PlayerAbility['element'] })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {ELEMENT_TYPES.map((el) => (
                      <option key={el} value={el}>
                        {el}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <CompactNum label="Damage Mult (%)" value={form.damageMultiplierPct} onChange={(v) => setForm({ ...form, damageMultiplierPct: v })} />
                <CompactNum label="Flat Damage" value={form.flatDamage} onChange={(v) => setForm({ ...form, flatDamage: v })} />
                <CompactNum label="Hit Count" value={form.hitCount} onChange={(v) => setForm({ ...form, hitCount: v })} />
                <CompactNum label="Ignore DEF (%)" value={form.ignoreDefPct} onChange={(v) => setForm({ ...form, ignoreDefPct: v })} />
                <CompactNum label="Cooldown (dtk)" value={form.cooldownSec} onChange={(v) => setForm({ ...form, cooldownSec: v })} />
                <CompactNum label="Cast Time (dtk)" value={form.castTimeSec} onChange={(v) => setForm({ ...form, castTimeSec: v })} />
                <CompactNum label="Biaya Energi" value={form.energyCost} onChange={(v) => setForm({ ...form, energyCost: v })} />
                <CompactNum label="Tambah Energi" value={form.energyGain} onChange={(v) => setForm({ ...form, energyGain: v })} />
                <CompactNum label="Heal (% Max HP)" value={form.healPct} onChange={(v) => setForm({ ...form, healPct: v })} />
                <CompactNum label="Shield (% Max HP)" value={form.shieldPct} onChange={(v) => setForm({ ...form, shieldPct: v })} />
                <CompactNum label="Buff ATK (%)" value={form.buffAtkPct} onChange={(v) => setForm({ ...form, buffAtkPct: v })} />
                <CompactNum label="Buff DEF (%)" value={form.buffDefPct} onChange={(v) => setForm({ ...form, buffDefPct: v })} />
                <CompactNum label="Durasi Buff (dtk)" value={form.buffDurationSec} onChange={(v) => setForm({ ...form, buffDurationSec: v })} />
                <label className="flex items-center gap-2 pt-5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.canCrit}
                    onChange={(e) => setForm({ ...form, canCrit: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  Bisa Critical
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Catatan Mekanik</span>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Efek tambahan, stun, syarat kombo, dll."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 px-6 py-4 bg-slate-50 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingForm}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {savingForm ? 'Menyimpan...' : 'Simpan Kemampuan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function CompactNum({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-[11px] font-medium text-slate-600">{label}</span>
      <input
        type="number"
        step="any"
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
      />
    </label>
  );
}
