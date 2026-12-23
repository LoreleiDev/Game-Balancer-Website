import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  CombatMode,
  CustomMechanicRule,
  CustomRuleEffect,
  CustomRuleTrigger,
  GameProject,
  MechanicsConfig,
  ReactiveDefenseMode,
  ResourceMode,
} from '../types/game';
import {
  CUSTOM_EFFECT_LABELS,
  CUSTOM_TRIGGER_LABELS,
  MECHANICS_PRESETS,
  normalizeMechanicsConfig,
} from '../lib/mechanicsPresets';

interface MechanicsTabProps {
  game: GameProject;
  onSaveMechanics: (cfg: MechanicsConfig) => Promise<void>;
}

export function MechanicsTab({ game, onSaveMechanics }: MechanicsTabProps) {
  const [cfg, setCfg] = useState<MechanicsConfig>(() =>
    normalizeMechanicsConfig(game.mechanicsConfig)
  );
  const [saving, setSaving] = useState(false);

  const applyPreset = (presetId: string) => {
    const found = MECHANICS_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setCfg({
      ...found.config,
      customRules: found.config.customRules.map((r) => ({ ...r })),
    });
  };

  const addCustomRule = () => {
    if (cfg.customRules.length >= 20) return;
    const next: CustomMechanicRule = {
      id: `rule_${Date.now().toString(36)}`,
      name: 'Mekanik Baru',
      enabled: true,
      trigger: 'on_weakness',
      triggerValue: 1,
      effectType: 'bonus_dmg_pct',
      effectValue: 25,
      description: '',
    };
    setCfg({ ...cfg, presetId: 'custom', customRules: [...cfg.customRules, next] });
  };

  const updateRule = (id: string, patch: Partial<CustomMechanicRule>) => {
    setCfg({
      ...cfg,
      presetId: 'custom',
      customRules: cfg.customRules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  };

  const removeRule = (id: string) => {
    setCfg({
      ...cfg,
      presetId: 'custom',
      customRules: cfg.customRules.filter((r) => r.id !== id),
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveMechanics(cfg);
    } finally {
      setSaving(false);
    }
  };

  const markCustom = (patch: Partial<MechanicsConfig>) => {
    setCfg({ ...cfg, presetId: 'custom', ...patch });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Sistem & Mekanik Pertarungan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pilih preset (Persona / Metaphor, Expedition 33, JRPG klasik, atau ARPG), lalu sesuaikan
            aturan atau buat modul mekanik sendiri.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Menyimpan...' : 'Simpan Mekanik'}
        </button>
      </div>

      {/* Presets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        {MECHANICS_PRESETS.map((preset) => {
          const active = cfg.presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                active
                  ? 'bg-blue-50/70 border-blue-600'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <p className={`text-sm font-semibold ${active ? 'text-blue-800' : 'text-slate-900'}`}>
                  {preset.name}
                </p>
                <p className="text-[11px] font-medium text-slate-500 mt-0.5">{preset.reference}</p>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{preset.description}</p>
            </button>
          );
        })}
      </div>

      {/* Core Structure */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm font-semibold text-slate-900">1. Struktur Giliran & Resource</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Tentukan apakah pertarungan berjalan Real-Time atau Turn-Based beserta nama resource
            (Energi, MP/SP, atau AP).
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-600">Mode Battle</span>
            <select
              value={cfg.combatMode}
              onChange={(e) => markCustom({ combatMode: e.target.value as CombatMode })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
            >
              <option value="realtime">Action Real-Time</option>
              <option value="turn_based">Turn-Based</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-600">Jenis Resource</span>
            <select
              value={cfg.resourceMode}
              onChange={(e) => {
                const mode = e.target.value as ResourceMode;
                markCustom({
                  resourceMode: mode,
                  resourceLabel: mode === 'ap' ? 'AP' : mode === 'mp' ? 'SP / MP' : 'Energi',
                });
              }}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
            >
              <option value="energy">Energi (Action)</option>
              <option value="mp">MP / SP (JRPG)</option>
              <option value="ap">AP (Expedition 33)</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-600">Nama Resource</span>
            <input
              type="text"
              maxLength={24}
              value={cfg.resourceLabel}
              onChange={(e) => markCustom({ resourceLabel: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
            />
          </label>
          <NumField
            label="Resource Awal (%)"
            value={cfg.startingResourcePct}
            onChange={(v) => markCustom({ startingResourcePct: v })}
          />
          <NumField
            label="Regen / Ronde"
            value={cfg.resourceGainPerTurn}
            onChange={(v) => markCustom({ resourceGainPerTurn: v })}
          />
          <NumField
            label="Ikon Giliran / Ronde"
            value={cfg.baseTurnsPerRound}
            onChange={(v) => markCustom({ baseTurnsPerRound: v })}
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.itemConsumesTurn}
            onChange={(e) => markCustom({ itemConsumesTurn: e.target.checked })}
            className="rounded border-slate-300 text-blue-600"
          />
          Penggunaan item menghabiskan 1 giliran (matikan jika item berupa aksi bebas)
        </label>
      </div>

      {/* Two-Column Specialized JRPG Modules */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Press Turn / 1 More (Persona / Metaphor) */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              2. Press Turn, 1 More & Baton Pass
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Terinspirasi Persona & Metaphor: ReFantazio — memberi giliran ekstra saat menyerang
              kelemahan atau crit.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
            <ToggleField
              label="Extra Turn saat kena Kelemahan"
              checked={cfg.extraTurnOnWeakness}
              onChange={(v) => markCustom({ extraTurnOnWeakness: v })}
            />
            <ToggleField
              label="Extra Turn saat Critical Hit"
              checked={cfg.extraTurnOnCrit}
              onChange={(v) => markCustom({ extraTurnOnCrit: v })}
            />
            <ToggleField
              label="Penalti giliran saat serangan Resist"
              checked={cfg.resistTurnPenalty}
              onChange={(v) => markCustom({ resistTurnPenalty: v })}
            />
            <ToggleField
              label="Aktifkan Baton Pass / Estafet DMG"
              checked={cfg.batonPassEnabled}
              onChange={(v) => markCustom({ batonPassEnabled: v })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <NumField
              label="Maks Bonus Turn / Ronde"
              value={cfg.maxBonusTurnsPerRound}
              onChange={(v) => markCustom({ maxBonusTurnsPerRound: v })}
            />
            <NumField
              label="Bonus DMG Baton Pass (%/rantai)"
              value={cfg.batonPassDamageStepPct}
              onChange={(v) => markCustom({ batonPassDamageStepPct: v })}
            />
          </div>
        </div>

        {/* Reactive Parry, Dodge & QTE (Expedition 33) */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              3. Aksi Reaktif: QTE, Parry & Dodge
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Terinspirasi Clair Obscur: Expedition 33 — timing serangan aktif dan parry/counter
              saat giliran musuh.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-600">
                Pertahanan Reaktif Saat Boss Menyerang
              </span>
              <select
                value={cfg.reactiveDefenseMode}
                onChange={(e) =>
                  markCustom({ reactiveDefenseMode: e.target.value as ReactiveDefenseMode })
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                <option value="none">Tidak Ada (Terima Damage Biasa)</option>
                <option value="dodge_only">Dodge Saja</option>
                <option value="parry_dodge">Parry & Dodge + Counterattack</option>
              </select>
            </label>
            <div className="pt-5">
              <ToggleField
                label="Aktifkan QTE Timing Serangan"
                checked={cfg.qteEnabled}
                onChange={(v) => markCustom({ qteEnabled: v })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <NumField
              label="Rasio Sukses QTE (%)"
              value={cfg.qteSuccessRatePct}
              onChange={(v) => markCustom({ qteSuccessRatePct: v })}
            />
            <NumField
              label="Bonus DMG QTE (%)"
              value={cfg.qteBonusDamagePct}
              onChange={(v) => markCustom({ qteBonusDamagePct: v })}
            />
            <NumField
              label="Rasio Parry (%)"
              value={cfg.parrySuccessRatePct}
              onChange={(v) => markCustom({ parrySuccessRatePct: v })}
            />
            <NumField
              label="Rasio Dodge (%)"
              value={cfg.dodgeSuccessRatePct}
              onChange={(v) => markCustom({ dodgeSuccessRatePct: v })}
            />
            <NumField
              label="Reduksi DMG Parry (%)"
              value={cfg.parryDamageReductionPct}
              onChange={(v) => markCustom({ parryDamageReductionPct: v })}
            />
            <NumField
              label="Counter ATK Parry (%)"
              value={cfg.parryCounterMultiplierPct}
              onChange={(v) => markCustom({ parryCounterMultiplierPct: v })}
            />
            <NumField
              label={`Bonus ${cfg.resourceLabel} / Parry`}
              value={cfg.parryResourceGain}
              onChange={(v) => markCustom({ parryResourceGain: v })}
            />
          </div>
        </div>
      </div>

      {/* Break / Stagger & Finisher */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              4. Break / Stagger Gauge & Serangan Penutup
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Mengatur ambang stun boss, bonus damage saat Break, dan serangan kombo penutup seperti
              All-Out Attack, Synthesis, atau Gradient Attack.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <ToggleField
              label="Aktifkan Stagger"
              checked={cfg.staggerEnabled}
              onChange={(v) => markCustom({ staggerEnabled: v })}
            />
            <ToggleField
              label="Aktifkan Finisher"
              checked={cfg.finisherEnabled}
              onChange={(v) => markCustom({ finisherEnabled: v })}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <NumField
            label="Max Gauge"
            value={cfg.staggerGaugeMax}
            onChange={(v) => markCustom({ staggerGaugeMax: v })}
          />
          <NumField
            label="Gain / Hit"
            value={cfg.staggerPerHit}
            onChange={(v) => markCustom({ staggerPerHit: v })}
          />
          <NumField
            label="Bonus Kelemahan"
            value={cfg.staggerWeaknessBonus}
            onChange={(v) => markCustom({ staggerWeaknessBonus: v })}
          />
          <NumField
            label="DMG Saat Break (%)"
            value={cfg.staggerDamageMultiplierPct}
            onChange={(v) => markCustom({ staggerDamageMultiplierPct: v })}
          />
          <NumField
            label="Boss Skip (Ronde)"
            value={cfg.staggerSkipTurns}
            onChange={(v) => markCustom({ staggerSkipTurns: v })}
          />
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-600">Nama Finisher</span>
            <input
              type="text"
              maxLength={50}
              value={cfg.finisherName}
              onChange={(e) => markCustom({ finisherName: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
            />
          </label>
          <NumField
            label="Mult Finisher (%)"
            value={cfg.finisherMultiplierPct}
            onChange={(v) => markCustom({ finisherMultiplierPct: v })}
          />
        </div>
      </div>

      {/* Custom User-Defined Rules */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              5. Modul Mekanik Kustom Sendiri ({cfg.customRules.length}/20)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tambahkan aturan unik game Anda (mis. Stain, Archetype Synergy, Biaya HP Skill Fisik,
              Gradient Charge). Semua aturan aktif langsung dieksekusi di Simulator Battle.
            </p>
          </div>
          <button
            type="button"
            onClick={addCustomRule}
            disabled={cfg.customRules.length >= 20}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Mekanik Kustom
          </button>
        </div>

        {cfg.customRules.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6 border border-dashed border-slate-200 rounded-lg">
            Belum ada modul mekanik tambahan. Klik "Tambah Mekanik Kustom" untuk membuat aturan
            unik seperti bonus damage berantai, biaya HP, atau regen resource khusus.
          </p>
        ) : (
          <div className="space-y-3">
            {cfg.customRules.map((rule) => (
              <div
                key={rule.id}
                className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={rule.enabled}
                    onChange={(e) => updateRule(rule.id, { enabled: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <input
                    type="text"
                    maxLength={50}
                    value={rule.name}
                    onChange={(e) => updateRule(rule.id, { name: e.target.value })}
                    placeholder="Nama mekanik (mis: Archetype Synthesis)"
                    className="flex-1 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md"
                  />
                  <button
                    type="button"
                    onClick={() => removeRule(rule.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                    aria-label="Hapus aturan kustom"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-500">Pemicu</span>
                    <select
                      value={rule.trigger}
                      onChange={(e) =>
                        updateRule(rule.id, { trigger: e.target.value as CustomRuleTrigger })
                      }
                      className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    >
                      {(Object.keys(CUSTOM_TRIGGER_LABELS) as CustomRuleTrigger[]).map((k) => (
                        <option key={k} value={k}>
                          {CUSTOM_TRIGGER_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </label>
                  {rule.trigger === 'every_n_turns' ? (
                    <NumField
                      label="Setiap N Giliran"
                      value={rule.triggerValue}
                      onChange={(v) => updateRule(rule.id, { triggerValue: v })}
                    />
                  ) : (
                    <div className="hidden sm:block" />
                  )}
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-500">Efek Mekanik</span>
                    <select
                      value={rule.effectType}
                      onChange={(e) =>
                        updateRule(rule.id, { effectType: e.target.value as CustomRuleEffect })
                      }
                      className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    >
                      {(Object.keys(CUSTOM_EFFECT_LABELS) as CustomRuleEffect[]).map((k) => (
                        <option key={k} value={k}>
                          {CUSTOM_EFFECT_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <NumField
                    label="Nilai Efek"
                    value={rule.effectValue}
                    onChange={(v) => updateRule(rule.id, { effectValue: v })}
                  />
                </div>
                <input
                  type="text"
                  maxLength={200}
                  value={rule.description}
                  onChange={(e) => updateRule(rule.id, { description: e.target.value })}
                  placeholder="Deskripsi singkat cara kerja mekanik ini..."
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ToggleField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="rounded border-slate-300 text-blue-600"
      />
      <span>{label}</span>
    </label>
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
