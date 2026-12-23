import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  BattleItem,
  EFFECT_STATS,
  EffectStat,
  GameProject,
  ITEM_CATEGORIES,
  ItemCategory,
} from '../types/game';
import { computePlayerStats } from '../lib/formulaEngine';

interface ItemsTabProps {
  game: GameProject;
  items: BattleItem[];
  onSaveItem: (
    data: Omit<BattleItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
}

const EMPTY_ITEM: Omit<BattleItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
  name: '',
  category: 'Heal',
  effectStat: 'HP%',
  effectValue: 30,
  durationSec: 0,
  cooldownSec: 12,
  maxPerBattle: 3,
  cost: 150,
  notes: '',
};

export function ItemsTab({ game, items, onSaveItem, onDeleteItem }: ItemsTabProps) {
  const [filter, setFilter] = useState<'Semua' | ItemCategory>('Semua');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [form, setForm] = useState(EMPTY_ITEM);
  const [saving, setSaving] = useState(false);

  const playerStats = useMemo(() => computePlayerStats(game.playerConfig), [game.playerConfig]);
  const dr = game.formulaConfig.itemDiminishingReturn / 100;

  const filtered = useMemo(
    () => (filter === 'Semua' ? items : items.filter((i) => i.category === filter)),
    [items, filter]
  );

  // Calculate total effective value across max uses considering diminishing return
  const calcTotalValue = (item: BattleItem) => {
    let total = 0;
    for (let u = 0; u < Math.max(1, item.maxPerBattle); u++) {
      const factor = Math.max(0.2, Math.pow(1 - dr, u));
      total += item.effectValue * factor;
    }
    return Math.round(total * 10) / 10;
  };

  const openCreate = () => {
    setEditingId(undefined);
    setForm({ ...EMPTY_ITEM });
    setModalOpen(true);
  };

  const openEdit = (item: BattleItem) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      category: item.category,
      effectStat: item.effectStat,
      effectValue: item.effectValue,
      durationSec: item.durationSec,
      cooldownSec: item.cooldownSec,
      maxPerBattle: item.maxPerBattle,
      cost: item.cost,
      notes: item.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await onSaveItem(form, editingId);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const totalHealPotential = items
    .filter((i) => i.category === 'Heal' || i.effectStat === 'HP' || i.effectStat === 'HP%')
    .reduce((sum, i) => {
      const perUseHp =
        i.effectStat === 'HP%' ? playerStats.maxHp * (i.effectValue / 100) : i.effectValue;
      let acc = 0;
      for (let u = 0; u < i.maxPerBattle; u++) {
        acc += perUseHp * Math.max(0.2, Math.pow(1 - dr, u));
      }
      return sum + acc;
    }, 0);

  return (
    <div className="space-y-6">
      {/* Compact balancing summary bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <p className="text-xs text-slate-500">Total Item Terdaftar</p>
          <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
            {items.length} item
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Batas slot battle: {game.playerConfig.maxItemSlots} slot
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Potensi Total Heal per Battle</p>
          <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
            {Math.round(totalHealPotential).toLocaleString('id-ID')} HP
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Setara {Math.round((totalHealPotential / Math.max(1, playerStats.maxHp)) * 100)}% Max HP
            player
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Diminishing Return Pemakaian Ulang</p>
          <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
            -{game.formulaConfig.itemDiminishingReturn}%
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Mencegah spam item tanpa batas saat lawan boss
          </p>
        </div>
      </div>

      {/* Filter + Add */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(['Semua', 'Heal', 'Mana / Energi', 'Buff Stat', 'Shield', 'Debuff', 'Serangan / Bomb', 'Revive'] as const).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filter === cat
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            )
          )}
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Tambah Item
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-600">
              Belum ada item battle yang cocok dengan filter ini.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              Tambah Item Battle
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="text-left px-5 py-3">Item & Catatan</th>
                  <th className="text-left px-3 py-3">Kategori</th>
                  <th className="text-right px-3 py-3">Efek</th>
                  <th className="text-right px-3 py-3">Durasi / CD</th>
                  <th className="text-right px-3 py-3">Max Pakai</th>
                  <th className="text-right px-3 py-3">Total Efektif</th>
                  <th className="text-right px-3 py-3">Biaya</th>
                  <th className="text-right px-5 py-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => {
                  const totalEff = calcTotalValue(item);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-900">{item.name}</div>
                        {item.notes && (
                          <div className="text-xs text-slate-500 mt-0.5 max-w-xs truncate">
                            {item.notes}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-xs text-slate-600">{item.category}</td>
                      <td className="text-right px-3 py-3.5 font-mono tabular-nums text-xs text-slate-900 font-medium">
                        {item.effectStat} {item.effectValue >= 0 ? `+${item.effectValue}` : item.effectValue}
                      </td>
                      <td className="text-right px-3 py-3.5 font-mono tabular-nums text-xs text-slate-700">
                        {item.durationSec > 0 ? `${item.durationSec}s` : 'Instan'} / {item.cooldownSec}s
                      </td>
                      <td className="text-right px-3 py-3.5 font-mono tabular-nums text-xs text-slate-700">
                        {item.maxPerBattle}×
                      </td>
                      <td className="text-right px-3 py-3.5 font-mono tabular-nums text-xs text-blue-700 font-medium">
                        {totalEff.toLocaleString('id-ID')}
                      </td>
                      <td className="text-right px-3 py-3.5 font-mono tabular-nums text-xs text-slate-600">
                        {item.cost.toLocaleString('id-ID')}
                      </td>
                      <td className="text-right px-5 py-3.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                          aria-label="Edit item"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                          aria-label="Hapus item"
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

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-xl bg-white border border-slate-200 rounded-xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-semibold text-slate-900">
                {editingId ? 'Edit Item Battle' : 'Tambah Item Battle'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Nama Item *</span>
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
                  <span className="text-xs font-medium text-slate-700">Kategori</span>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as ItemCategory })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {ITEM_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Stat Efek</span>
                  <select
                    value={form.effectStat}
                    onChange={(e) => setForm({ ...form, effectStat: e.target.value as EffectStat })}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {EFFECT_STATS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Nilai Efek</span>
                  <input
                    type="number"
                    step="any"
                    value={form.effectValue}
                    onChange={(e) => setForm({ ...form, effectValue: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Durasi (dtk)</span>
                  <input
                    type="number"
                    step="any"
                    value={form.durationSec}
                    onChange={(e) => setForm({ ...form, durationSec: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Cooldown (dtk)</span>
                  <input
                    type="number"
                    step="any"
                    value={form.cooldownSec}
                    onChange={(e) => setForm({ ...form, cooldownSec: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Max / Battle</span>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={form.maxPerBattle}
                    onChange={(e) => setForm({ ...form, maxPerBattle: parseInt(e.target.value, 10) || 0 })}
                    className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Biaya / Harga</span>
                  <input
                    type="number"
                    min={0}
                    value={form.cost}
                    onChange={(e) => setForm({ ...form, cost: parseInt(e.target.value, 10) || 0 })}
                    className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Catatan Balancing</span>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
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
                {saving ? 'Menyimpan...' : 'Simpan Item'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
