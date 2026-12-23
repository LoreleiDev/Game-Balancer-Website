import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ActiveSection,
  BattleItem,
  BossProfile,
  GameProject,
  PlayerAbility,
  SimulationSnapshot,
} from '../types/game';
import { analyzeBossBalance, computePlayerStats } from '../lib/formulaEngine';
import { getMechanicsSummaryLabel } from '../lib/mechanicsPresets';

interface OverviewTabProps {
  game: GameProject;
  items: BattleItem[];
  bosses: BossProfile[];
  abilities: PlayerAbility[];
  simulations: SimulationSnapshot[];
  onNavigate: (tab: ActiveSection) => void;
}

export function OverviewTab({
  game,
  items,
  bosses,
  abilities,
  simulations,
  onNavigate,
}: OverviewTabProps) {
  const playerStats = useMemo(() => computePlayerStats(game.playerConfig), [game.playerConfig]);

  const bossAnalyses = useMemo(
    () =>
      bosses.map((boss) =>
        analyzeBossBalance(boss, game.playerConfig, abilities, game.formulaConfig)
      ),
    [bosses, game.playerConfig, abilities, game.formulaConfig]
  );

  const avgTtk = bossAnalyses.length
    ? Math.round(
        (bossAnalyses.reduce((s, a) => s + a.estimatedTtkSec, 0) / bossAnalyses.length) * 10
      ) / 10
    : 0;

  const balancedCount = bossAnalyses.filter((a) => a.status === 'Seimbang').length;

  const chartData = bossAnalyses.map((a) => ({
    name: a.boss.name.length > 16 ? a.boss.name.slice(0, 15) + '…' : a.boss.name,
    TTK: Math.min(300, Math.round(a.estimatedTtkSec)),
    Bertahan: Math.min(300, Math.round(a.playerSurvivalSec)),
  }));

  const statusColor = (status: string) => {
    if (status === 'Seimbang') return 'text-emerald-700';
    if (status === 'Terlalu Mudah') return 'text-blue-700';
    if (status === 'Burst Terlalu Cepat') return 'text-amber-700';
    return 'text-red-700';
  };

  return (
    <div className="space-y-8">
      {/* Header Summary */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-slate-500">
            {game.genre} · {getMechanicsSummaryLabel(game.mechanicsConfig)} · Mitigasi{' '}
            {game.formulaConfig.mitigationModel === 'percentage'
              ? 'Persentase'
              : game.formulaConfig.mitigationModel === 'flat_subtract'
              ? 'Pengurangan Datar'
              : game.formulaConfig.mitigationModel === 'hybrid'
              ? 'Hybrid'
              : 'Kustom'}
          </p>
          <h1 className="text-2xl font-bold text-slate-900 font-display tracking-tight">
            {game.name}
          </h1>
          {game.description && (
            <p className="text-sm text-slate-600 leading-relaxed">{game.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('mechanics')}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            Mekanik Game
          </button>
          <button
            type="button"
            onClick={() => onNavigate('formulas')}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            Atur Rumus
          </button>
          <button
            type="button"
            onClick={() => onNavigate('simulator')}
            className="px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Simulasi Battle
          </button>
        </div>
      </div>

      {/* KPI Row — Flat hairline dividers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs text-slate-500">Kemampuan Player</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-1">
            {abilities.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Lv.{playerStats.level} · {playerStats.atk.toLocaleString('id-ID')} ATK
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Item Battle</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-1">
            {items.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Batas {game.playerConfig.maxItemSlots} slot · DR {game.formulaConfig.itemDiminishingReturn}%
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Boss Terdaftar</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-1">
            {bosses.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {balancedCount} dari {bosses.length} dalam rentang seimbang
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Rata-rata TTK Estimasi</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-1">
            {avgTtk}s
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Target {game.formulaConfig.targetTtkMinSec}–{game.formulaConfig.targetTtkMaxSec}s
          </p>
        </div>
      </div>

      {/* Analysis Chart & Notes */}
      {bossAnalyses.length > 0 ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Perbandingan TTK vs Daya Tahan Player (detik)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tanpa pemakaian item. Garis putus-putus menandakan rentang target TTK.
                </p>
              </div>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#475569' }} unit="s" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      borderColor: '#e2e8f0',
                      fontSize: '12px',
                      borderRadius: '8px',
                    }}
                  />
                  <ReferenceLine
                    y={game.formulaConfig.targetTtkMinSec}
                    stroke="#d97706"
                    strokeDasharray="4 4"
                  />
                  <ReferenceLine
                    y={game.formulaConfig.targetTtkMaxSec}
                    stroke="#dc2626"
                    strokeDasharray="4 4"
                  />
                  <Bar dataKey="TTK" fill="#2563eb" radius={[4, 4, 0, 0]} name="Estimasi TTK (dtk)" />
                  <Bar
                    dataKey="Bertahan"
                    fill="#0f172a"
                    radius={[4, 4, 0, 0]}
                    name="Tahan Tanpa Item (dtk)"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              Riwayat Simulasi Terbaru
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Bandingkan hasil uji setelah mengubah rumus atau stat.
            </p>
            {simulations.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-8 space-y-3">
                <p className="text-xs text-slate-500 max-w-xs">
                  Belum ada simulasi tersimpan. Jalankan pertarungan uji untuk merekam performa item
                  dan rotasi skill.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('simulator')}
                  className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                >
                  Buka Simulator Battle
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {simulations.slice(0, 6).map((sim) => (
                  <div key={sim.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{sim.bossName}</p>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {sim.durationSec}s · Sisa HP {sim.playerHpLeftPct}% · {sim.itemsUsedCount} item
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium shrink-0 ${
                        sim.outcome === 'Menang'
                          ? 'text-emerald-700'
                          : sim.outcome === 'Kalah'
                          ? 'text-red-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {sim.outcome}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Boss Balance Matrix Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Matriks Keseimbangan Boss</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Dihitung otomatis dari stat player, daftar skill/ultimate, dan rumus aktif saat ini.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('bosses')}
            className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap cursor-pointer"
          >
            Kelola Boss
          </button>
        </div>

        {bossAnalyses.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-600">Belum ada boss yang ditambahkan di game ini.</p>
            <button
              type="button"
              onClick={() => onNavigate('bosses')}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              Tambah Boss Pertama
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="text-left px-5 py-3">Boss</th>
                  <th className="text-right px-4 py-3">HP + Shield</th>
                  <th className="text-right px-4 py-3">DPS Player</th>
                  <th className="text-right px-4 py-3">DPS Boss</th>
                  <th className="text-right px-4 py-3">Est. TTK</th>
                  <th className="text-right px-4 py-3">Tahan Tanpa Item</th>
                  <th className="text-left px-5 py-3">Evaluasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bossAnalyses.map((row) => (
                  <tr key={row.boss.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{row.boss.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {row.boss.tier} · Lv.{row.boss.level} · Lemah {row.boss.weakness}
                      </div>
                    </td>
                    <td className="text-right px-4 py-3.5 font-mono tabular-nums text-slate-700">
                      {(row.boss.maxHp + row.boss.armorShield).toLocaleString('id-ID')}
                    </td>
                    <td className="text-right px-4 py-3.5 font-mono tabular-nums text-slate-700">
                      {row.effectivePlayerDps.toLocaleString('id-ID')}/dtk
                    </td>
                    <td className="text-right px-4 py-3.5 font-mono tabular-nums text-slate-700">
                      {row.bossDps.toLocaleString('id-ID')}/dtk
                    </td>
                    <td className="text-right px-4 py-3.5 font-mono tabular-nums font-medium text-slate-900">
                      {row.estimatedTtkSec}s
                    </td>
                    <td className="text-right px-4 py-3.5 font-mono tabular-nums text-slate-700">
                      {row.playerSurvivalSec}s
                    </td>
                    <td className="px-5 py-3.5">
                      <div className={`text-xs font-semibold ${statusColor(row.status)}`}>
                        {row.status}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 max-w-xs">
                        {row.statusReason}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
