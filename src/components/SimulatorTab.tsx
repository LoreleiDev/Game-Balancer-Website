import { useEffect, useMemo, useState } from 'react';
import { Play, Save, Trash2 } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BattleItem,
  BossProfile,
  GameProject,
  ItemRule,
  PlayerAbility,
  PlayerExecutionProfile,
  SimulationSnapshot,
} from '../types/game';
import { BattleSimulationResult, runBattleSimulation } from '../lib/formulaEngine';
import { getMechanicsSummaryLabel, normalizeMechanicsConfig } from '../lib/mechanicsPresets';

interface SimulatorTabProps {
  game: GameProject;
  items: BattleItem[];
  bosses: BossProfile[];
  abilities: PlayerAbility[];
  simulations: SimulationSnapshot[];
  onSaveSnapshot: (snap: Omit<SimulationSnapshot, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
  onDeleteSnapshot: (id: string) => Promise<void>;
}

export function SimulatorTab({
  game,
  items,
  bosses,
  abilities,
  simulations,
  onSaveSnapshot,
  onDeleteSnapshot,
}: SimulatorTabProps) {
  const [selectedBossId, setSelectedBossId] = useState<string>(bosses[0]?.id ?? '');
  const [playerLevel, setPlayerLevel] = useState<number>(game.playerConfig.level);
  const [maxDurationSec, setMaxDurationSec] = useState<number>(180);
  const [executionProfile, setExecutionProfile] = useState<PlayerExecutionProfile>('average');
  const [itemRules, setItemRules] = useState<ItemRule[]>([]);
  const [result, setResult] = useState<BattleSimulationResult | null>(null);
  const [savingSnap, setSavingSnap] = useState(false);

  const mechanics = useMemo(
    () => normalizeMechanicsConfig(game.mechanicsConfig),
    [game.mechanicsConfig]
  );
  const isTurnBased = mechanics.combatMode === 'turn_based';

  // Sync default boss & smart item triggers
  useEffect(() => {
    if (!selectedBossId && bosses[0]) setSelectedBossId(bosses[0].id);
  }, [bosses, selectedBossId]);

  useEffect(() => {
    setItemRules((prev) => {
      const existingMap = new Map(prev.map((r) => [r.itemId, r]));
      return items.map((it) => {
        const saved = existingMap.get(it.id);
        if (saved) return saved;
        if (it.category === 'Heal') {
          return { itemId: it.id, enabled: true, trigger: 'hp_below_pct', threshold: 45 };
        }
        if (it.category === 'Mana / Energi') {
          return { itemId: it.id, enabled: true, trigger: 'energy_below_pct', threshold: 35 };
        }
        if (it.category === 'Buff Stat' || it.category === 'Debuff') {
          return { itemId: it.id, enabled: true, trigger: 'boss_phase_2', threshold: 50 };
        }
        if (it.category === 'Revive') {
          return { itemId: it.id, enabled: true, trigger: 'hp_below_pct', threshold: 1 };
        }
        return { itemId: it.id, enabled: true, trigger: 'battle_start', threshold: 0 };
      });
    });
  }, [items]);

  const activeBoss = bosses.find((b) => b.id === selectedBossId) ?? bosses[0];

  const handleRun = () => {
    if (!activeBoss) return;
    const sim = runBattleSimulation({
      playerConfig: game.playerConfig,
      formula: game.formulaConfig,
      mechanics,
      boss: activeBoss,
      abilities,
      items,
      itemRules,
      playerLevelOverride: playerLevel,
      maxDurationSec,
      executionProfile,
    });
    setResult(sim);
  };

  const handleSaveSnapshot = async () => {
    if (!result || !activeBoss) return;
    setSavingSnap(true);
    try {
      await onSaveSnapshot({
        bossId: activeBoss.id,
        bossName: activeBoss.name,
        outcome: result.outcome,
        durationSec: result.durationSec,
        playerHpLeftPct: result.playerHpLeftPct,
        bossHpLeftPct: result.bossHpLeftPct,
        totalPlayerDps: result.totalPlayerDps,
        totalBossDps: result.totalBossDps,
        itemsUsedCount: result.itemsUsedCount,
        formulaModel: game.formulaConfig.mitigationModel,
        summary: `Lv.${playerLevel} · ${result.recommendation}`.slice(0, 240),
      });
    } finally {
      setSavingSnap(false);
    }
  };

  const updateRule = (itemId: string, patch: Partial<ItemRule>) => {
    setItemRules((prev) =>
      prev.map((r) => (r.itemId === itemId ? { ...r, ...patch } : r))
    );
  };

  const maxDamage = useMemo(() => {
    if (!result || result.damageBySource.length === 0) return 1;
    return Math.max(...result.damageBySource.map((d) => d.damage), 1);
  }, [result]);

  if (bosses.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
        <h2 className="text-base font-semibold text-slate-900">Belum Ada Boss untuk Disimulasikan</h2>
        <p className="text-sm text-slate-500">
          Tambahkan minimal satu boss di menu Boss & Mekanik untuk menjalankan simulasi battle.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Configuration Panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 text-xs">
          <span className="text-slate-500">
            Sistem Aktif:{' '}
            <strong className="text-slate-900">{getMechanicsSummaryLabel(mechanics)}</strong>
            {isTurnBased ? ` · Resource: ${mechanics.resourceLabel}` : ''}
          </span>
          {mechanics.customRules.filter((r) => r.enabled).length > 0 && (
            <span className="text-blue-700 font-medium">
              {mechanics.customRules.filter((r) => r.enabled).length} aturan kustom aktif
            </span>
          )}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 flex-1 max-w-3xl">
            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-slate-700">Pilih Boss</span>
              <select
                value={activeBoss?.id ?? ''}
                onChange={(e) => setSelectedBossId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {bosses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.tier})
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Level Uji Player</span>
              <input
                type="number"
                min={1}
                max={999}
                value={playerLevel}
                onChange={(e) => setPlayerLevel(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
              />
            </label>
            {isTurnBased ? (
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Profil Eksekusi</span>
                <select
                  value={executionProfile}
                  onChange={(e) => setExecutionProfile(e.target.value as PlayerExecutionProfile)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="average">Rata-rata</option>
                  <option value="perfect">Sempurna (100%)</option>
                  <option value="casual">Pemula</option>
                </select>
              </label>
            ) : (
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Batas Waktu (dtk)</span>
                <input
                  type="number"
                  min={10}
                  max={600}
                  value={maxDurationSec}
                  onChange={(e) => setMaxDurationSec(Math.max(10, parseInt(e.target.value, 10) || 180))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </label>
            )}
          </div>

          <button
            type="button"
            onClick={handleRun}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Play className="w-4 h-4" /> Jalankan Simulasi
          </button>
        </div>

        {/* Item automation rules */}
        {items.length > 0 && (
          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-700">
              Aturan Penggunaan Item Selama Battle
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {items.map((it) => {
                const rule = itemRules.find((r) => r.itemId === it.id);
                if (!rule) return null;
                return (
                  <div
                    key={it.id}
                    className="flex flex-wrap items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={(e) => updateRule(it.id, { enabled: e.target.checked })}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <span className="font-medium text-slate-900 min-w-[110px] truncate">
                      {it.name}
                    </span>
                    {it.category === 'Revive' ? (
                      <span className="text-slate-500">Otomatis saat HP = 0</span>
                    ) : (
                      <>
                        <select
                          value={rule.trigger}
                          onChange={(e) =>
                            updateRule(it.id, {
                              trigger: e.target.value as ItemRule['trigger'],
                            })
                          }
                          className="px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                        >
                          <option value="hp_below_pct">HP &le; %</option>
                          <option value="energy_below_pct">{mechanics.resourceLabel} &le; %</option>
                          <option value="boss_phase_2">Saat Boss Fase 2</option>
                          <option value="battle_start">Awal Battle</option>
                          <option value="interval_sec">Tiap N {isTurnBased ? 'ronde' : 'detik'}</option>
                        </select>
                        {(rule.trigger === 'hp_below_pct' ||
                          rule.trigger === 'energy_below_pct' ||
                          rule.trigger === 'interval_sec') && (
                          <input
                            type="number"
                            value={rule.threshold}
                            onChange={(e) =>
                              updateRule(it.id, { threshold: parseFloat(e.target.value) || 0 })
                            }
                            className="w-16 px-2 py-1 bg-white border border-slate-300 rounded font-mono tabular-nums text-[11px]"
                          />
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Simulation Output */}
      {result && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span
                  className={`text-lg font-bold font-display ${
                    result.outcome === 'Menang'
                      ? 'text-emerald-700'
                      : result.outcome === 'Kalah'
                      ? 'text-red-700'
                      : 'text-amber-700'
                  }`}
                >
                  Hasil: {result.outcome}
                </span>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  {result.durationSec} {result.unitLabel} · DMG/
                  {result.unitLabel === 'ronde' ? 'ronde' : 'dtk'} Player{' '}
                  {result.totalPlayerDps.toLocaleString('id-ID')} · Boss{' '}
                  {result.totalBossDps.toLocaleString('id-ID')}
                </span>
              </div>
              {result.combatMode === 'turn_based' && (
                <p className="text-xs text-slate-600 font-mono tabular-nums">
                  1 More: {result.extraTurnsTriggered}× · Parry: {result.parriesTriggered}× · Dodge:{' '}
                  {result.dodgesTriggered}× · Break: {result.staggersTriggered}× · Finisher:{' '}
                  {result.finishersTriggered}× · Aturan Kustom: {result.customRuleTriggers}×
                </p>
              )}
              <p className="text-sm text-slate-600">{result.recommendation}</p>
            </div>
            <button
              type="button"
              onClick={handleSaveSnapshot}
              disabled={savingSnap}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> {savingSnap ? 'Menyimpan...' : 'Simpan Hasil Uji'}
            </button>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* HP Curve */}
            <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-1">
                Kurva Sisa HP Player vs Boss (%)
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Sisa HP Player: {result.playerHpLeftPct}% · Sisa HP Boss: {result.bossHpLeftPct}% · Item terpakai: {result.itemsUsedCount}×
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={result.timeline} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="sec"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      unit={result.unitLabel === 'ronde' ? 'r' : 's'}
                    />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#fff',
                        borderColor: '#e2e8f0',
                        fontSize: '12px',
                        borderRadius: '8px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="playerHpPct"
                      stroke="#2563eb"
                      fill="#dbeafe"
                      fillOpacity={0.5}
                      strokeWidth={2}
                      name="HP Player (%)"
                    />
                    <Area
                      type="monotone"
                      dataKey="bossHpPct"
                      stroke="#dc2626"
                      fill="#fee2e2"
                      fillOpacity={0.35}
                      strokeWidth={2}
                      name="HP Boss (%)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Damage Breakdown */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">Kontribusi Damage</h3>
              <div className="space-y-3">
                {result.damageBySource.map((src) => (
                  <div key={src.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 truncate">{src.name}</span>
                      <span className="font-mono tabular-nums text-slate-600 shrink-0 ml-2">
                        {src.damage.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{ width: `${Math.max(4, (src.damage / maxDamage) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              {result.itemBreakdown.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">Item Terpakai</p>
                  {result.itemBreakdown.map((ib) => (
                    <div key={ib.name} className="flex justify-between text-xs text-slate-600">
                      <span>{ib.name}</span>
                      <span className="font-mono tabular-nums">{ib.count}×</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Battle Log */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">Log Kronologis Pertarungan</h3>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
              {result.logs.map((entry, idx) => (
                <div key={idx} className="px-5 py-2.5 flex items-start gap-4">
                  <span className="font-mono tabular-nums text-slate-400 w-12 shrink-0">
                    {result.unitLabel === 'ronde' ? `R${entry.sec}` : `${entry.sec.toFixed(1)}s`}
                  </span>
                  <span
                    className={`w-14 shrink-0 font-medium ${
                      entry.actor === 'Player'
                        ? 'text-blue-700'
                        : entry.actor === 'Boss'
                        ? 'text-red-700'
                        : entry.actor === 'Item'
                        ? 'text-emerald-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {entry.actor}
                  </span>
                  <span className="font-medium text-slate-800">{entry.action}</span>
                  <span className="text-slate-500 ml-auto text-right">{entry.detail}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Saved Snapshot History */}
      {simulations.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">Arsip Hasil Simulasi Tersimpan</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                  <th className="text-left px-5 py-2.5">Boss</th>
                  <th className="text-left px-3 py-2.5">Hasil</th>
                  <th className="text-right px-3 py-2.5">Durasi</th>
                  <th className="text-right px-3 py-2.5">Player DPS</th>
                  <th className="text-right px-3 py-2.5">Sisa HP</th>
                  <th className="text-right px-3 py-2.5">Item</th>
                  <th className="text-right px-5 py-2.5">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {simulations.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-2.5 font-medium text-slate-900">{s.bossName}</td>
                    <td
                      className={`px-3 py-2.5 font-medium ${
                        s.outcome === 'Menang'
                          ? 'text-emerald-700'
                          : s.outcome === 'Kalah'
                          ? 'text-red-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {s.outcome}
                    </td>
                    <td className="text-right px-3 py-2.5 font-mono tabular-nums">{s.durationSec}s</td>
                    <td className="text-right px-3 py-2.5 font-mono tabular-nums">
                      {s.totalPlayerDps.toLocaleString('id-ID')}
                    </td>
                    <td className="text-right px-3 py-2.5 font-mono tabular-nums">
                      {s.playerHpLeftPct}%
                    </td>
                    <td className="text-right px-3 py-2.5 font-mono tabular-nums">
                      {s.itemsUsedCount}×
                    </td>
                    <td className="text-right px-5 py-2.5">
                      <button
                        type="button"
                        onClick={() => onDeleteSnapshot(s.id)}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        aria-label="Hapus riwayat simulasi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
