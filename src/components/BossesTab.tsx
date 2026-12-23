import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  BOSS_TIERS,
  BossProfile,
  BossTier,
  ELEMENT_TYPES,
  GameProject,
  PlayerAbility,
  WEAKNESS_TYPES,
} from '../types/game';
import { analyzeBossBalance } from '../lib/formulaEngine';

interface BossesTabProps {
  game: GameProject;
  bosses: BossProfile[];
  abilities: PlayerAbility[];
  onSaveBoss: (
    data: Omit<BossProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteBoss: (id: string) => Promise<void>;
}

const EMPTY_BOSS: Omit<BossProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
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
  phase2DefMultiplier: 1.15,
  armorShield: 2000,
  notes: '',
};

export function BossesTab({ game, bosses, abilities, onSaveBoss, onDeleteBoss }: BossesTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [form, setForm] = useState(EMPTY_BOSS);
  const [saving, setSaving] = useState(false);

  const analyses = useMemo(
    () =>
      bosses.map((b) => analyzeBossBalance(b, game.playerConfig, abilities, game.formulaConfig)),
    [bosses, game.playerConfig, abilities, game.formulaConfig]
  );

  const openCreate = () => {
    setEditingId(undefined);
    setForm({ ...EMPTY_BOSS });
    setModalOpen(true);
  };

  const openEdit = (b: BossProfile) => {
    setEditingId(b.id);
    setForm({
      name: b.name,
      tier: b.tier,
      level: b.level,
      maxHp: b.maxHp,
      atk: b.atk,
      def: b.def,
      element: b.element,
      weakness: b.weakness,
      attackIntervalSec: b.attackIntervalSec,
      enrageTimeSec: b.enrageTimeSec,
      enrageAtkMultiplier: b.enrageAtkMultiplier,
      phaseCount: b.phaseCount,
      phase2ThresholdPct: b.phase2ThresholdPct,
      phase2AtkMultiplier: b.phase2AtkMultiplier,
      phase2DefMultiplier: b.phase2DefMultiplier,
      armorShield: b.armorShield,
      notes: b.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await onSaveBoss(form, editingId);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const statusTextClass = (s: string) => {
    if (s === 'Seimbang') return 'text-emerald-700';
    if (s === 'Terlalu Mudah') return 'text-blue-700';
    if (s === 'Burst Terlalu Cepat') return 'text-amber-700';
    return 'text-red-700';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Daftar Boss & Mekanik Fase</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Atur HP, armor shield, enrage timer, serta perubahan stat di Fase 2.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Tambah Boss
        </button>
      </div>

      {analyses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">Belum ada boss pada proyek game ini.</p>
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            Buat Boss Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {analyses.map(({ boss, estimatedTtkSec, playerSurvivalSec, bossDps, status, statusReason }) => (
            <div
              key={boss.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">
                    {boss.tier} · Lv.{boss.level} · Elemen {boss.element} / Lemah {boss.weakness}
                  </p>
                  <h3 className="text-lg font-semibold text-slate-900 font-display mt-0.5">
                    {boss.name}
                  </h3>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(boss)}
                    className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                    aria-label="Edit boss"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteBoss(boss.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                    aria-label="Hapus boss"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3 py-3 border-y border-slate-100 text-xs">
                <div>
                  <span className="text-slate-500 block">HP / Shield</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {boss.maxHp.toLocaleString('id-ID')}
                  </span>
                  {boss.armorShield > 0 && (
                    <span className="font-mono tabular-nums text-[11px] text-slate-500 block">
                      +{boss.armorShield.toLocaleString('id-ID')}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-500 block">ATK / Intv</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {boss.atk}
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-500 block">
                    tiap {boss.attackIntervalSec}s
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">DEF</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {boss.def}
                  </span>
                  <span className="text-[11px] text-slate-500 block">
                    {boss.phaseCount} fase
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Enrage</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {boss.enrageTimeSec > 0 ? `${boss.enrageTimeSec}s` : 'Tidak'}
                  </span>
                  {boss.enrageTimeSec > 0 && (
                    <span className="font-mono tabular-nums text-[11px] text-slate-500 block">
                      ATK ×{boss.enrageAtkMultiplier}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600 tabular-nums">
                    TTK <strong className="text-slate-900">{estimatedTtkSec}s</strong> · Bertahan{' '}
                    <strong className="text-slate-900">{playerSurvivalSec}s</strong> · DPS Boss{' '}
                    <strong className="text-slate-900">{bossDps}</strong>
                  </span>
                  <span className={`font-semibold ${statusTextClass(status)}`}>{status}</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">{statusReason}</p>
                {boss.notes && (
                  <p className="text-xs text-slate-600 pt-1 italic">{boss.notes}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-2xl max-h-[90vh] bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-semibold text-slate-900">
                {editingId ? 'Edit Boss' : 'Tambah Boss'}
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
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Nama Boss *</span>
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
                  <span className="text-xs font-medium text-slate-700">Tier</span>
                  <select
                    value={form.tier}
                    onChange={(e) => setForm({ ...form, tier: e.target.value as BossTier })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {BOSS_TIERS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
                <NumField label="Level" value={form.level} onChange={(v) => setForm({ ...form, level: v })} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <NumField label="Max HP" value={form.maxHp} onChange={(v) => setForm({ ...form, maxHp: v })} />
                <NumField label="Armor Shield" value={form.armorShield} onChange={(v) => setForm({ ...form, armorShield: v })} />
                <NumField label="ATK" value={form.atk} onChange={(v) => setForm({ ...form, atk: v })} />
                <NumField label="DEF" value={form.def} onChange={(v) => setForm({ ...form, def: v })} />
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-slate-600">Elemen Boss</span>
                  <select
                    value={form.element}
                    onChange={(e) => setForm({ ...form, element: e.target.value as BossProfile['element'] })}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    {ELEMENT_TYPES.map((el) => (
                      <option key={el} value={el}>
                        {el}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-slate-600">Kelemahan</span>
                  <select
                    value={form.weakness}
                    onChange={(e) => setForm({ ...form, weakness: e.target.value as BossProfile['weakness'] })}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    {WEAKNESS_TYPES.map((el) => (
                      <option key={el} value={el}>
                        {el}
                      </option>
                    ))}
                  </select>
                </label>
                <NumField label="Interval Serang (dtk)" value={form.attackIntervalSec} onChange={(v) => setForm({ ...form, attackIntervalSec: v })} />
                <NumField label="Jumlah Fase" value={form.phaseCount} onChange={(v) => setForm({ ...form, phaseCount: v })} />
              </div>

              <div className="pt-3 border-t border-slate-200">
                <h4 className="text-xs font-semibold text-slate-700 mb-2.5">
                  Mekanik Fase 2 & Enrage
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <NumField label="Threshold Fase 2 (%)" value={form.phase2ThresholdPct} onChange={(v) => setForm({ ...form, phase2ThresholdPct: v })} />
                  <NumField label="ATK Mult Fase 2" value={form.phase2AtkMultiplier} onChange={(v) => setForm({ ...form, phase2AtkMultiplier: v })} />
                  <NumField label="DEF Mult Fase 2" value={form.phase2DefMultiplier} onChange={(v) => setForm({ ...form, phase2DefMultiplier: v })} />
                  <NumField label="Enrage Timer (dtk)" value={form.enrageTimeSec} onChange={(v) => setForm({ ...form, enrageTimeSec: v })} />
                  <NumField label="Enrage ATK Mult" value={form.enrageAtkMultiplier} onChange={(v) => setForm({ ...form, enrageAtkMultiplier: v })} />
                </div>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Catatan Pola & Telegraph</span>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Contoh: Menembakkan serangan AoE tiap 12 detik, rentan stun saat shield pecah..."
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
                disabled={saving}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Boss'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function NumField({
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
