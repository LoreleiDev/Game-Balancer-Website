import { useMemo, useState } from 'react';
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
  CritFormulaMode,
  FormulaConfig,
  GameProject,
  MitigationModel,
} from '../types/game';
import { computeDamage, evaluateFormula } from '../lib/formulaEngine';

interface FormulasTabProps {
  game: GameProject;
  onSaveFormula: (cfg: FormulaConfig) => Promise<void>;
}

const PRESET_FORMULAS: { label: string; expr: string }[] = [
  {
    label: 'RPG Persentase (Standar)',
    expr: 'max(1, (ATK * (MULT / 100) + FLAT) * (K / (DEF + K)) * CRIT * ELEM)',
  },
  {
    label: 'Klasik (ATK - DEF)',
    expr: 'max(1, (ATK * (MULT / 100) - DEF * 0.7) * CRIT * ELEM)',
  },
  {
    label: 'Scaling Level Dinamis',
    expr: 'max(1, (ATK * (1 + LEVEL * 0.02) * (MULT / 100)) * (K / (DEF + K)) * CRIT * ELEM)',
  },
];

export function FormulasTab({ game, onSaveFormula }: FormulasTabProps) {
  const [cfg, setCfg] = useState<FormulaConfig>(game.formulaConfig);
  const [saving, setSaving] = useState(false);

  // Quick live sandbox inputs
  const [testAtk, setTestAtk] = useState(500);
  const [testDef, setTestDef] = useState(200);
  const [testMult, setTestMult] = useState(200);
  const [testFlat, setTestFlat] = useState(0);
  const [testWeakness, setTestWeakness] = useState(false);

  const customEval = useMemo(() => {
    const K = Math.max(1, cfg.defenseConstantK);
    const critMult =
      cfg.critFormulaMode === 'never'
        ? 1
        : cfg.critFormulaMode === 'always'
        ? game.playerConfig.critDamage / 100
        : 1 + (game.playerConfig.critRate / 100) * (game.playerConfig.critDamage / 100 - 1);
    const elemMult = testWeakness ? 1 + cfg.elementalWeaknessBonus / 100 : 1;
    return evaluateFormula(cfg.customDamageFormula, {
      ATK: testAtk,
      DEF: testDef,
      MULT: testMult,
      FLAT: testFlat,
      K,
      HP: game.playerConfig.baseHp,
      LEVEL: game.playerConfig.level,
      CRIT: critMult,
      ELEM: elemMult,
      IGN_DEF: 0,
    });
  }, [cfg, testAtk, testDef, testMult, testFlat, testWeakness, game.playerConfig]);

  const testDamage = useMemo(
    () =>
      Math.round(
        computeDamage({
          atk: testAtk,
          def: testDef,
          multPct: testMult,
          flatDmg: testFlat,
          level: game.playerConfig.level,
          hp: game.playerConfig.baseHp,
          critRatePct: game.playerConfig.critRate,
          critDamagePct: game.playerConfig.critDamage,
          canCrit: true,
          attackElement: testWeakness ? 'Api' : 'Fisik',
          targetElement: 'Netral',
          targetWeakness: testWeakness ? 'Api' : 'Tidak Ada',
          formula: cfg,
        })
      ),
    [cfg, testAtk, testDef, testMult, testFlat, testWeakness, game.playerConfig]
  );

  // Curve data: Damage vs DEF (0 to 1000)
  const curveData = useMemo(() => {
    const pts = [];
    for (let def = 0; def <= 1000; def += 50) {
      const dmg = Math.round(
        computeDamage({
          atk: testAtk,
          def,
          multPct: testMult,
          flatDmg: testFlat,
          critRatePct: game.playerConfig.critRate,
          critDamagePct: game.playerConfig.critDamage,
          formula: cfg,
        })
      );
      const raw = Math.max(1, testAtk * (testMult / 100) + testFlat);
      pts.push({
        def,
        damage: dmg,
        mitigasiPct: Math.round(Math.max(0, Math.min(100, (1 - dmg / raw) * 100))),
      });
    }
    return pts;
  }, [cfg, testAtk, testMult, testFlat, game.playerConfig]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveFormula(cfg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Rumus & Konstanta Perhitungan</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Semua kalkulasi TTK, DPS, efektivitas item, dan simulasi battle mengikuti rumus di sini.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Menyimpan...' : 'Simpan Rumus'}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Formula Settings */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Model Mitigasi Damage</span>
              <select
                value={cfg.mitigationModel}
                onChange={(e) =>
                  setCfg({ ...cfg, mitigationModel: e.target.value as MitigationModel })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="percentage">Persentase — K / (DEF + K)</option>
                <option value="flat_subtract">Pengurangan Datar — ATK - 0.75 * DEF</option>
                <option value="hybrid">Hybrid — Pengurangan + Persentase</option>
                <option value="custom">Rumus Kustom (Ekspresi Sendiri)</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Mode Perhitungan Critical</span>
              <select
                value={cfg.critFormulaMode}
                onChange={(e) =>
                  setCfg({ ...cfg, critFormulaMode: e.target.value as CritFormulaMode })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="expected">Rata-rata Ekspektasi (1 + CR × (CD - 1))</option>
                <option value="always">Selalu Critical (Worst/Best Case)</option>
                <option value="never">Tanpa Critical</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <NumField label="Konstanta Armor (K)" value={cfg.defenseConstantK} onChange={(v) => setCfg({ ...cfg, defenseConstantK: v })} />
            <NumField label="Min Damage (%)" value={cfg.minDamagePercent} onChange={(v) => setCfg({ ...cfg, minDamagePercent: v })} />
            <NumField label="Bonus Elemen (%)" value={cfg.elementalWeaknessBonus} onChange={(v) => setCfg({ ...cfg, elementalWeaknessBonus: v })} />
            <NumField label="Resist Elemen (%)" value={cfg.elementalResistPenalty} onChange={(v) => setCfg({ ...cfg, elementalResistPenalty: v })} />
          </div>

          {/* Custom formula editor */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">
                Ekspresi Rumus Damage Kustom
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_FORMULAS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() =>
                      setCfg({ ...cfg, mitigationModel: 'custom', customDamageFormula: p.expr })
                    }
                    className="px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded transition-colors cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={2}
              maxLength={240}
              value={cfg.customDamageFormula}
              onChange={(e) => setCfg({ ...cfg, customDamageFormula: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:bg-white"
            />
            {customEval.error ? (
              <p className="text-xs text-red-600">Error sintaks: {customEval.error}</p>
            ) : (
              <p className="text-xs text-slate-500">
                Variabel: <span className="font-mono text-slate-700">ATK DEF MULT FLAT K HP LEVEL CRIT ELEM IGN_DEF</span> ·
                Fungsi: <span className="font-mono text-slate-700">min max abs floor ceil round sqrt pow</span>
              </p>
            )}
          </div>

          {/* Balance Targets */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <h3 className="text-xs font-semibold text-slate-800">Target Ritme Balancing</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <NumField label="TTK Min (dtk)" value={cfg.targetTtkMinSec} onChange={(v) => setCfg({ ...cfg, targetTtkMinSec: v })} />
              <NumField label="TTK Max (dtk)" value={cfg.targetTtkMaxSec} onChange={(v) => setCfg({ ...cfg, targetTtkMaxSec: v })} />
              <NumField label="Tahan Min (dtk)" value={cfg.targetPlayerSurvivalMinSec} onChange={(v) => setCfg({ ...cfg, targetPlayerSurvivalMinSec: v })} />
              <NumField label="DR Item (%)" value={cfg.itemDiminishingReturn} onChange={(v) => setCfg({ ...cfg, itemDiminishingReturn: v })} />
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Catatan Desain Perhitungan</span>
            <textarea
              rows={2}
              maxLength={500}
              value={cfg.notes}
              onChange={(e) => setCfg({ ...cfg, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </label>
        </div>

        {/* Right: Quick Calculator & Curve */}
        <div className="xl:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">Kalkulator Uji Cepat</h3>
            <div className="grid grid-cols-2 gap-3">
              <NumField label="ATK Penyerang" value={testAtk} onChange={setTestAtk} />
              <NumField label="DEF Target" value={testDef} onChange={setTestDef} />
              <NumField label="Multiplier Skill (%)" value={testMult} onChange={setTestMult} />
              <NumField label="Flat Bonus" value={testFlat} onChange={setTestFlat} />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={testWeakness}
                onChange={(e) => setTestWeakness(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              Aktifkan Bonus Kelemahan Elemen (+{cfg.elementalWeaknessBonus}%)
            </label>
            <div className="pt-3 border-t border-slate-100 flex items-end justify-between">
              <div>
                <p className="text-xs text-slate-500">Hasil Damage Akhir</p>
                <p className="text-3xl font-bold font-mono tabular-nums text-blue-700 mt-0.5">
                  {testDamage.toLocaleString('id-ID')}
                </p>
              </div>
              <div className="text-right text-xs text-slate-500 font-mono tabular-nums">
                Raw: {Math.round(testAtk * (testMult / 100) + testFlat).toLocaleString('id-ID')}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Kurva Damage vs DEF Target</h3>
              <p className="text-xs text-slate-500">
                Melihat seberapa curam pengurangan damage dari DEF 0 sampai 1.000.
              </p>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={curveData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="def" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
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
                    dataKey="damage"
                    stroke="#2563eb"
                    fill="#dbeafe"
                    strokeWidth={2}
                    name="Damage"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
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
