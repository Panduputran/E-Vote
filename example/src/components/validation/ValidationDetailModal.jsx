import { useState, useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Calculator,
  Coins,
  Edit3,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import { Modal, Button, Badge, Tabs } from '../ui';
import { applyValidationOverrides } from '../../api/borderoApi';
import { buildRuleDiagnostic } from '../../utils/validationRuleDiagnostics';
import {
  buildRowCompositeIdentity,
  parseStackedTreatyDisplay,
  getNoteBadgeMeta,
} from './validationConstants';

function formatNumber(val, decimals = 2) {
  if (val === null || val === undefined || val === '') return '-';
  const num = Number(val);
  if (isNaN(num)) return String(val);
  return num.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatDate(val) {
  if (!val) return '-';
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(val);
  }
}

const PREMI_VALIDATION_RULES = [
  { key: 'val_UW_YEAR', dbKey: 'val_UW YEAR', label: 'Underwriting Year (UW Year)' },
  { key: 'val_POI', dbKey: 'val_PERIOD OF INSURANCE', label: 'Period of Insurance (POI)' },
  { key: 'val_TSI_BREAKDOWN_SI', dbKey: 'val_100% TSI VS BREAKDOWN OF SI', label: '100% TSI vs Breakdown of SI' },
  { key: 'val_OCCUPATION_CODE', dbKey: 'val_OCCUPATION CODE', label: 'Occupation Code' },
  { key: 'val_CEDANT_SHARE', dbKey: "val_100% TSI VS CEDANT'S SHARE", label: "100% TSI vs Cedant's Share" },
  { key: 'val_SPREADING', dbKey: "val_CEDANT'S SHARE VS SPREADING", label: "Cedant's Share vs Spreading" },
  { key: 'val_SPREADING_QS_LIMIT', dbKey: 'val_SPREADING QS VS LIMIT', label: 'Spreading QS vs Limit' },
  { key: 'val_PERSENTASE_QS', dbKey: 'val_PERSENTASE QS', label: 'Persentase QS' },
  { key: 'val_CEDED_QS_LIMIT', dbKey: 'val_CEDED QS VS CEDED LIMIT', label: 'Ceded QS vs Ceded Limit' },
  { key: 'val_SPREADING_SURPLUS_LIMIT', dbKey: 'val_SPREADING SURPLUS VS LIMIT', label: 'Spreading Surplus vs Limit' },
  { key: 'val_MAXIMUM_SURPLUS', dbKey: 'val_MAXIMUM SURPLUS', label: 'Maximum Surplus' },
  { key: 'val_CEDED_SURPLUS_LIMIT', dbKey: 'val_CEDED SURPLUS LIMIT', label: 'Ceded Surplus Limit' },
  { key: 'val_100_CEDED_PREMIUM', dbKey: 'val_100% CEDED PREMIUM', label: '100% Ceded Premium vs Calc' },
];

const CLAIM_VALIDATION_RULES = [
  { key: 'val_POI', dbKey: 'val_PERIOD OF INSURANCE', label: 'Period of Insurance (POI)' },
  { key: 'val_OCCUPATION_CODE', dbKey: 'val_OCCUPATION CODE', label: 'Occupation Code' },
  { key: 'val_DOL_POI', dbKey: 'val_DATE OF LOSS BETWEEN POI', label: 'Date of Loss between POI' },
  { key: 'val_TOTAL_INCURRED_CLAIM', dbKey: 'val_TOTAL INCURED CLAIM 100%', label: 'Total Incurred Claim 100%' },
  { key: 'val_INCURRED_VS_TSI', dbKey: 'val_INCURRED CLAIM VS TSI100%', label: 'Incurred Claim vs 100% TSI' },
  { key: 'val_CEDANT_SHARE_SPREADING', dbKey: 'val_CEDANT SHARE VS SPREADING', label: 'Cedant Share vs Spreading' },
  { key: 'val_SPREADING_QS_LIMIT', dbKey: 'val_SPREADING QS VS LIMIT', label: 'Spreading QS vs Limit' },
  { key: 'val_PERSENTASE_QS', dbKey: 'val_PERSENTASE QS', label: 'Persentase QS' },
  { key: 'val_CEDED_QS_LIMIT', dbKey: 'val_CEDED QS VS CEDED LIMIT', label: 'Ceded QS vs Ceded Limit' },
  { key: 'val_SPREADING_SURPLUS_LIMIT', dbKey: 'val_SPREADING SURPLUS VS LIMIT', label: 'Spreading Surplus vs Limit' },
  { key: 'val_MAXIMUM_SURPLUS', dbKey: 'val_MAXIMUM SURPLUS', label: 'Maximum Surplus' },
  { key: 'val_CEDED_SURPLUS_LIMIT', dbKey: 'val_CEDED SURPLUS LIMIT', label: 'Ceded Surplus Limit' },
];

function normalizeValToken(val) {
  const str = String(val ?? '').trim().toUpperCase();
  if (str === 'VALID' || str === '1' || str === 'TRUE' || str === 'PASSED') return 'VALID';
  if (str === 'INVALID' || str === 'ERROR' || str === '0' || str === 'FALSE' || str === 'FAILED') return 'INVALID';
  return '-';
}

export default function ValidationDetailModal({
  isOpen,
  onClose,
  record,
  category = 'PREMI',
  onOverrideSuccess,
  onOpenCorrection,
  onOpenCashCallModal,
  onOpenPremiMatchModal,
}) {
  const [activeTab, setActiveTab] = useState('DIAGNOSTICS');
  const [savingOverride, setSavingOverride] = useState(false);
  const [expandedRuleKey, setExpandedRuleKey] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setExpandedRuleKey(null);
    }, 0);
    return () => clearTimeout(timer);
  }, [record, isOpen]);

  if (!isOpen || !record) return null;

  const isClaim =
    String(category || '').toUpperCase() === 'KLAIM' ||
    String(category || '').toUpperCase() === 'CLAIM' ||
    record.TOTAL_INCURRED_CLAIM_100 !== undefined ||
    record['TOTAL INCURRED CLAIM 100%'] !== undefined;

  const activeRulesList = isClaim ? CLAIM_VALIDATION_RULES : PREMI_VALIDATION_RULES;
  const savedOverridesMap = record.overridden_rules || {};

  // Evaluasi status efektif setiap rule
  const getEffectiveRuleStatus = (rule) => {
    const rawVal = record[rule.key] ?? record[rule.dbKey];
    return normalizeValToken(rawVal);
  };

  // Logika AND: baris menjadi VALID jika tidak ada satupun aturan val_* yang bernilai INVALID
  const hasAnyInvalidRule = activeRulesList.some(
    (rule) => getEffectiveRuleStatus(rule) === 'INVALID'
  );
  const isValid =
    record.has_manual_override || record.has_user_correction
      ? !hasAnyInvalidRule
      : record.flag_validation_error === 'VALID' || !record.VALIDATION_ERROR;

  const handleResetSavedOverride = async (rule) => {
    setSavingOverride(true);
    try {
      const rowId = buildRowCompositeIdentity(record, isClaim ? 'KLAIM' : 'PREMI');
      await applyValidationOverrides({
        category: rowId.category,
        reason: 'Reset ke kalkulasi standar SAS',
        items: [
          {
            ...rowId,
            rule_key: rule.dbKey,
            override_value: 'RESET',
          },
        ],
      });
      if (onOverrideSuccess) {
        await onOverrideSuccess();
      }
      onClose();
    } finally {
      setSavingOverride(false);
    }
  };

  const tabItems = [
    { value: 'DIAGNOSTICS', label: 'Data Details', icon: Calculator },
    { value: 'POLICY', label: isClaim ? 'Claim & Policy Attributes' : 'Policy & Insured Attributes', icon: FileText },
    { value: 'FINANCIAL', label: isClaim ? 'Claim Financials & Spreading' : 'Sum Insured & Risk Allocation', icon: Coins },
  ];

  const rawTags = (record.COMPLETENESS_ERROR || '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  const iprMissing = [];
  const valMissing = [];

  rawTags.forEach((tag) => {
    const upTag = tag.toUpperCase();
    let isValidationField = false;

    if (upTag.includes('TSI') || upTag.includes('100% TSI')) {
      if (!valMissing.includes('100% TSI')) valMissing.push('100% TSI');
      isValidationField = true;
    }
    if (upTag.includes('PREMIUM') || upTag.includes('PREMI')) {
      if (upTag.includes('CEDED') && !valMissing.includes('Premium (100% Ceded Premium)')) {
        valMissing.push('Premium (100% Ceded Premium)');
      } else if (upTag.includes('RATE') && !valMissing.includes('Premium Gross Rate')) {
        valMissing.push('Premium Gross Rate');
      } else if (upTag.includes('SHARE') && !valMissing.includes('Premium (Indonesia Re Share)')) {
        valMissing.push('Premium (Indonesia Re Share)');
      } else if (!valMissing.includes('100% Premium')) {
        valMissing.push('100% Premium');
      }
      isValidationField = true;
    }
    if (upTag.includes('OCCUPATION') || upTag.includes('OKUPASI')) {
      if (!valMissing.includes('OCCUPATION CODE')) valMissing.push('OCCUPATION CODE');
      isValidationField = true;
    }
    if (upTag.includes('CEDANT') && upTag.includes('SHARE')) {
      if (!valMissing.includes("Cedant's Share (% & In Amount)")) valMissing.push("Cedant's Share (% & In Amount)");
      isValidationField = true;
    }
    if (upTag.includes('SPREADING') || upTag.includes('RETENSI') || upTag.includes('RISK')) {
      if (!valMissing.includes('Spreading of Risk (OR, QS, Surplus)')) valMissing.push('Spreading of Risk (OR, QS, Surplus)');
      isValidationField = true;
    }
    if (upTag.includes('BREAKDOWN') || upTag.includes('MD/BUILDING') || upTag.includes('MACHINERY')) {
      if (!valMissing.includes('Breakdown of SI (MD/Building, Machinery, Stock, TPL, BI, Others)')) {
        valMissing.push('Breakdown of SI (MD/Building, Machinery, Stock, TPL, BI, Others)');
      }
      isValidationField = true;
    }
    if (upTag.includes('PERIOD') && (upTag.includes('START') || upTag.includes('END') || upTag.includes('INSURANCE'))) {
      if (!valMissing.includes('Period of Insurance (Start & End)')) valMissing.push('Period of Insurance (Start & End)');
      isValidationField = true;
    }

    if (!isValidationField) {
      if (!iprMissing.includes(tag)) {
        iprMissing.push(tag);
      }
    }
  });

  const noteMeta = getNoteBadgeMeta(record.NOTE);

  const renderRuleBadgeInteractive = (rule) => {
    const effStatus = getEffectiveRuleStatus(rule);
    const savedOverride = savedOverridesMap[rule.dbKey];
    const isCorrectedRule = Boolean(record.re_evaluated_rules?.[rule.dbKey]);

    const badgeNode =
      effStatus === 'VALID' ? (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold font-mono border transition-all bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800">
          <span>Valid</span>
          {isCorrectedRule && (
            <span className="px-1 py-0 rounded bg-[var(--color-brand)] text-white text-[9px] font-bold" title="Re-evaluated from User Correction">
              C
            </span>
          )}
          {savedOverride && (
            <span className="px-1 py-0 rounded bg-amber-200 text-amber-950 text-[9px] font-bold">
              Manual
            </span>
          )}
        </span>
      ) : effStatus === 'INVALID' ? (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold font-mono border transition-all bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800">
          <span>Invalid</span>
          {isCorrectedRule && (
            <span className="px-1 py-0 rounded bg-[var(--color-brand)] text-white text-[9px] font-bold" title="Re-evaluated from User Correction">
              C
            </span>
          )}
          {savedOverride && (
            <span className="px-1 py-0 rounded bg-amber-200 text-amber-950 text-[9px] font-bold">
              Manual
            </span>
          )}
        </span>
      ) : (
        <span className="text-[var(--color-ink-muted)] font-mono text-xs">-</span>
      );

    return (
      <div className="flex items-center gap-1.5">
        {badgeNode}
        {savedOverride && (
          <button
            type="button"
            onClick={() => handleResetSavedOverride(rule)}
            disabled={savingOverride}
            className="p-0.5 rounded text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] cursor-pointer"
            title={`Reset ke hasil awal SAS (${savedOverride.original_value || 'Default'})${savedOverride.reason ? ` · Alasan: ${savedOverride.reason}` : ''}`}
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        )}
      </div>
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-3 flex-wrap">
          <span>{isClaim ? 'Claim Bordero Validation Details' : 'Bordero Validation Record Details'}</span>
          <Badge tone={isValid ? 'valid' : 'danger'}>
            {isValid ? 'Valid' : 'Invalid'}
          </Badge>
          {record.has_user_correction && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)]">
              User Corrected ({Object.keys(record.corrected_fields || {}).length} Field)
            </span>
          )}
          {record.has_manual_override && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-400">
              Manual Override Active
            </span>
          )}
        </div>
      }
      description={`Policy: ${record.POLICY_NUMBER || '-'}${isClaim && record.CLAIM_NO ? ` · Claim: ${record.CLAIM_NO}` : ''} · ${record.CEDANT_NAME || record.CEDANT_CODE} · ${record.PERIOD}`}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4 py-1">
        {/* Quick Header Summary Card */}
        <div className="p-3.5 bg-[var(--color-surface-sunken)] rounded-[var(--radius-surface)] border border-[var(--color-line)] flex items-center justify-between gap-4 flex-wrap">
          <div>
            <span className="text-[11px] text-[var(--color-ink-muted)] block">Insured Name</span>
            <span className="text-xs font-bold text-[var(--color-ink)] block max-w-md truncate">
              {record.INSURED_NAME || '-'}
            </span>
          </div>

          {isClaim && (
            <div className="flex items-center gap-5 flex-wrap">
              <div>
                <span className="text-[11px] text-[var(--color-ink-muted)] block">Claim Reference No</span>
                <span className="text-xs font-bold font-mono text-[var(--color-ink)] block">
                  {record.CLAIM_NO || '-'}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-[var(--color-ink-muted)] block">Total Incurred Claim 100%</span>
                <span className="text-sm font-bold font-mono text-[var(--color-brand)] block">
                  {formatNumber(record.TOTAL_INCURRED_CLAIM_100)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Tab Navigation */}
        <Tabs
          items={tabItems}
          value={activeTab}
          onChange={setActiveTab}
        />

        {/* TAB 1: DETAIL DATA & ERROR DIAGNOSTICS */}
        {activeTab === 'DIAGNOSTICS' && (
          <div className="space-y-4">
            {/* Variance Cards */}
            {isClaim ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)]">
                  <span className="text-[11px] text-[var(--color-ink-muted)] block mb-1">
                    Variance: 100% Incurred Claim vs Breakdown
                  </span>
                  <span className={`text-sm font-bold font-mono ${
                    Math.abs(Number(record.dif_TOTAL_INCURRED_CLAIM || 0)) >= 1 ? 'text-[var(--color-danger)]' : 'text-[var(--color-valid)]'
                  }`}>
                    {formatNumber(record.dif_TOTAL_INCURRED_CLAIM)}
                  </span>
                  <span className="text-[10px] text-[var(--color-ink-muted)] block mt-0.5 font-mono">dif_TOTAL_INCURRED_CLAIM</span>
                </div>

                <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)]">
                  <span className="text-[11px] text-[var(--color-ink-muted)] block mb-1">
                    Variance: Cedant Share vs Claim Spreading
                  </span>
                  <span className={`text-sm font-bold font-mono ${
                    Math.abs(Number(record.dif_CEDANT_SHARE_SPREADING || 0)) >= 1 ? 'text-[var(--color-danger)]' : 'text-[var(--color-valid)]'
                  }`}>
                    {formatNumber(record.dif_CEDANT_SHARE_SPREADING)}
                  </span>
                  <span className="text-[10px] text-[var(--color-ink-muted)] block mt-0.5 font-mono">dif_CEDANT_SHARE_SPREADING</span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)]">
                  <span className="text-[11px] text-[var(--color-ink-muted)] block mb-1">
                    Variance: 100% TSI vs Breakdown SI
                  </span>
                  <span className={`text-sm font-bold font-mono ${
                    Math.abs(Number(record.dif_TSI_BREAKDOWN_SI || 0)) >= 1 ? 'text-[var(--color-danger)]' : 'text-[var(--color-valid)]'
                  }`}>
                    {formatNumber(record.dif_TSI_BREAKDOWN_SI)}
                  </span>
                  <span className="text-[10px] text-[var(--color-ink-muted)] block mt-0.5 font-mono">dif_TSI_BREAKDOWN_SI</span>
                </div>

                <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)]">
                  <span className="text-[11px] text-[var(--color-ink-muted)] block mb-1">
                    Variance: 100% TSI vs Cedant Share
                  </span>
                  <span className={`text-sm font-bold font-mono ${
                    Math.abs(Number(record.dif_TSI_CEDANT_SHARE || 0)) >= 1 ? 'text-[var(--color-danger)]' : 'text-[var(--color-valid)]'
                  }`}>
                    {formatNumber(record.dif_TSI_CEDANT_SHARE)}
                  </span>
                  <span className="text-[10px] text-[var(--color-ink-muted)] block mt-0.5 font-mono">dif_TSI_CEDANT_SHARE</span>
                </div>

                <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)]">
                  <span className="text-[11px] text-[var(--color-ink-muted)] block mb-1">
                    Variance: Cedant Share vs Spreading
                  </span>
                  <span className={`text-sm font-bold font-mono ${
                    Math.abs(Number(record.dif_CEDANT_SHARE_SPREADING || 0)) >= 1 ? 'text-[var(--color-danger)]' : 'text-[var(--color-valid)]'
                  }`}>
                    {formatNumber(record.dif_CEDANT_SHARE_SPREADING)}
                  </span>
                  <span className="text-[10px] text-[var(--color-ink-muted)] block mt-0.5 font-mono">dif_CEDANT_SHARE_SPREADING</span>
                </div>
              </div>
            )}

            {/* Validation Rules Matrix + Manual Override Mode */}
            <div className="p-4 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--color-line)] flex-wrap gap-2">
                <div>
                  <span className="text-xs font-bold text-[var(--color-ink)] block">
                    {isClaim
                      ? `Claim Actuarial & Treaty Limit Rule Checks (${CLAIM_VALIDATION_RULES.length} Rules)`
                      : `Premium Actuarial & Treaty Limit Rule Checks (${PREMI_VALIDATION_RULES.length} Rules)`}
                  </span>
                  <span className="text-[11px] text-[var(--color-ink-muted)]">
                    Validation Status dihitung otomatis dengan logika <strong>AND</strong> (Valid jika seluruh aturan bernilai Valid).
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {onOpenCorrection && (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={Edit3}
                      onClick={() => {
                        onClose();
                        onOpenCorrection(record, null);
                      }}
                    >
                      Correct Row Data
                    </Button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {activeRulesList.map((rule) => {
                  const savedMeta = savedOverridesMap[rule.dbKey];
                  const isExpanded = expandedRuleKey === rule.dbKey;
                  const diag = isExpanded ? buildRuleDiagnostic(record, rule.dbKey, isClaim ? 'KLAIM' : 'PREMI') : null;
                  return (
                    <div
                      key={rule.key}
                      className={`flex flex-col justify-between px-2.5 py-2 rounded border transition-colors ${
                        isExpanded ? 'sm:col-span-2 ring-1 ring-[var(--color-brand)]/45 ' : ''
                      }${
                        savedMeta
                          ? 'bg-amber-50/30 dark:bg-amber-950/20 border-amber-300/70'
                          : 'bg-[var(--color-surface-sunken)] border-[var(--color-line)]/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedRuleKey((prev) => (prev === rule.dbKey ? null : rule.dbKey))}
                          className="flex items-center gap-1.5 text-left text-[11px] font-medium text-[var(--color-ink)] hover:text-[var(--color-brand)] truncate pr-2 cursor-pointer"
                          title="Klik untuk melihat diagnosa & reason aturan ini"
                        >
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[var(--color-ink-muted)]" />}
                          <span className="truncate">{rule.label}</span>
                        </button>
                        {renderRuleBadgeInteractive(rule)}
                      </div>
                      {isExpanded && diag && (
                        <div className="mt-2 pt-2 border-t border-[var(--color-line)] space-y-2 text-[11px]">
                          <div className="flex items-start gap-1.5 text-[var(--color-ink)]">
                            <Info className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0 mt-0.5" />
                            <span>{diag.summaryText}</span>
                          </div>
                          {diag.comparisons.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {diag.comparisons.map((cmp, idxC) => (
                                <div key={idxC} className="p-1.5 rounded bg-[var(--color-surface)] border border-[var(--color-line)] flex items-center justify-between gap-2">
                                  <span className="text-[10px] text-[var(--color-ink-muted)]">{cmp.label}:</span>
                                  <span className="font-mono font-semibold text-[var(--color-ink)]">{cmp.actual}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          {onOpenCorrection && (
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onOpenCorrection(record, rule.dbKey);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--color-brand)] text-white text-[10px] font-bold hover:bg-[var(--color-brand-hover)] cursor-pointer transition-colors"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>Koreksi Field Terkait</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                      {savedMeta && (
                        <div className="mt-1 pt-1 border-t border-amber-200/60 dark:border-amber-800/50 text-[10px] text-[var(--color-ink-muted)] flex items-center justify-between gap-2">
                          <span>Asal SAS: <strong>{savedMeta.original_value || '-'}</strong></span>
                          {savedMeta.reason && (
                            <span className="truncate italic" title={savedMeta.reason}>
                              &ldquo;{savedMeta.reason}&rdquo;
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {!isClaim && (() => {
              const cededPremRep = Number(record._100_CEDED_PREMIUM ?? record['PREMIUM 100% CEDED PREMIUM'] ?? 0);
              const cededPremCalc = Number(record.PREMI_100_CEDED_PREMIUM_CALC ?? record['PREMI 100% CEDED PREMIUM CALC'] ?? 0);
              const hasCededFields =
                record._100_CEDED_PREMIUM != null ||
                record['PREMIUM 100% CEDED PREMIUM'] != null ||
                record.PREMI_100_CEDED_PREMIUM_CALC != null ||
                record['PREMI 100% CEDED PREMIUM CALC'] != null;
              if (!hasCededFields && record['val_100% CEDED PREMIUM'] == null) return null;
              const diffCeded = cededPremRep - cededPremCalc;
              const cededRule = PREMI_VALIDATION_RULES[12];
              return (
                <div className="p-4 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--color-line)] flex-wrap">
                    <div>
                      <span className="text-xs font-bold text-[var(--color-ink)] block">
                        Validasi 100% Ceded Premium
                      </span>
                      <span className="text-[11px] text-[var(--color-ink-muted)]">
                        Perbandingan <strong>PREMIUM 100% CEDED PREMIUM</strong> (Cedant) vs <strong>PREMI 100% CEDED PREMIUM CALC</strong> (Kalkulasi Sistem).
                      </span>
                    </div>
                    {renderRuleBadgeInteractive(cededRule)}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="p-2.5 bg-[var(--color-surface-sunken)] rounded border border-[var(--color-line)]/60">
                      <span className="text-[10px] text-[var(--color-ink-muted)] block mb-0.5">
                        PREMIUM 100% CEDED PREMIUM
                      </span>
                      <span className="font-mono font-bold text-[var(--color-ink)]">
                        {formatNumber(record._100_CEDED_PREMIUM ?? record['PREMIUM 100% CEDED PREMIUM'])}
                      </span>
                    </div>
                    <div className="p-2.5 bg-[var(--color-surface-sunken)] rounded border border-[var(--color-line)]/60">
                      <span className="text-[10px] text-[var(--color-ink-muted)] block mb-0.5">
                        PREMI 100% CEDED PREMIUM CALC
                      </span>
                      <span className="font-mono font-bold text-[var(--color-brand)]">
                        {formatNumber(record.PREMI_100_CEDED_PREMIUM_CALC ?? record['PREMI 100% CEDED PREMIUM CALC'])}
                      </span>
                    </div>
                    <div className="p-2.5 bg-[var(--color-surface-sunken)] rounded border border-[var(--color-line)]/60">
                      <span className="text-[10px] text-[var(--color-ink-muted)] block mb-0.5">
                        Selisih (Reported - Calc)
                      </span>
                      <span
                        className={`font-mono font-bold ${
                          Math.abs(diffCeded) >= 1 ? 'text-[var(--color-danger)]' : 'text-[var(--color-valid)]'
                        }`}
                      >
                        {formatNumber(diffCeded)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {!isClaim && (() => {
              const indoreShareRepRaw = record.PREMIUM_INDORE_SHARE ?? record['PREMIUM INDORE SHARE'];
              const indoreShareCalcRaw = record.PREMIUM_INDORE_SHARE_CALC ?? record['PREMIUM INDORE SHARE CALC'];
              if (indoreShareRepRaw == null && indoreShareCalcRaw == null) return null;
              const indoreShareRep = Number(indoreShareRepRaw ?? 0);
              const indoreShareCalc = Number(indoreShareCalcRaw ?? 0);
              const diffIndore = indoreShareRep - indoreShareCalc;
              const absDiffIndore = Math.abs(diffIndore);
              return (
                <div className="p-4 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--color-line)] flex-wrap">
                    <div>
                      <span className="text-xs font-bold text-[var(--color-ink)] block">
                        Perbandingan Indonesia Re Share (Bordero vs Calc)
                      </span>
                      <span className="text-[11px] text-[var(--color-ink-muted)]">
                        Perbandingan <strong>PREMIUM INDORE SHARE</strong> (Bordero) vs <strong>PREMIUM INDORE SHARE CALC</strong> (Kalkulasi Formula).
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="p-2.5 bg-[var(--color-surface-sunken)] rounded border border-[var(--color-line)]/60">
                      <span className="text-[10px] text-[var(--color-ink-muted)] block mb-0.5">
                        PREMIUM INDORE SHARE (Bordero)
                      </span>
                      <span
                        className={`font-mono font-bold ${
                          indoreShareRep < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--color-ink)]'
                        }`}
                      >
                        {formatNumber(indoreShareRepRaw)}
                      </span>
                    </div>
                    <div className="p-2.5 bg-[var(--color-surface-sunken)] rounded border border-[var(--color-line)]/60">
                      <span className="text-[10px] text-[var(--color-ink-muted)] block mb-0.5">
                        PREMIUM INDORE SHARE (Calc)
                      </span>
                      <span
                        className={`font-mono font-bold ${
                          indoreShareCalc < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--color-brand)]'
                        }`}
                      >
                        {formatNumber(indoreShareCalcRaw)}
                      </span>
                    </div>
                    <div className="p-2.5 bg-[var(--color-surface-sunken)] rounded border border-[var(--color-line)]/60">
                      <span className="text-[10px] text-[var(--color-ink-muted)] block mb-0.5">
                        Selisih (|Bordero − Calc|)
                      </span>
                      <span
                        className={`font-mono font-bold ${
                          absDiffIndore >= 1 ? 'text-[var(--color-danger)]' : 'text-[var(--color-valid)]'
                        }`}
                        title={`Bordero − Calc: ${formatNumber(diffIndore)}`}
                      >
                        {formatNumber(absDiffIndore)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Error Diagnostics Detail */}
            <div className="space-y-3">
              {record.VALIDATION_ERROR && (
                <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)]">
                  <span className="text-xs font-semibold text-[var(--color-ink)] block mb-1">
                    Validation Error Description
                  </span>
                  <p className="text-xs text-[var(--color-danger)] font-medium font-mono bg-[var(--color-danger-soft)] p-2.5 rounded-[var(--radius-control)] border border-[var(--color-danger)]/20 whitespace-pre-wrap">
                    {record.VALIDATION_ERROR}
                  </p>
                </div>
              )}

              {/* Section 1: IPR Mandatory Fields */}
              <div className="p-4 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-xs">
                <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-[var(--color-line)]">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span className="text-xs font-bold text-[var(--color-ink)]">
                      1. IPR Mandatory Fields (Standard IPR Attributes)
                    </span>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border shadow-xs ${
                    iprMissing.length > 0
                      ? 'bg-rose-200 text-rose-950 border-rose-400 dark:bg-rose-900/80 dark:text-rose-100 dark:border-rose-600'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800'
                  }`}>
                    {iprMissing.length > 0 ? `${iprMissing.length} Missing Fields` : 'Complete'}
                  </span>
                </div>
                {iprMissing.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {iprMissing.map((item, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-100 text-rose-950 dark:bg-rose-950/80 dark:text-rose-100 border border-rose-400 dark:border-rose-600 rounded-md text-xs font-mono font-semibold shadow-xs tracking-wide"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-700 dark:text-rose-300 shrink-0" />
                        <span>{item}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--color-valid)] italic flex items-center gap-1.5 py-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>All mandatory IPR standard attributes are complete.</span>
                  </p>
                )}
              </div>

              {/* Section 2: Validation Required Fields */}
              <div className="p-4 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-xs">
                <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-[var(--color-line)]">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span className="text-xs font-bold text-[var(--color-ink)]">
                      2. Validation Required Fields (Formula Calculation Dependencies)
                    </span>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border shadow-xs ${
                    valMissing.length > 0
                      ? 'bg-rose-200 text-rose-950 border-rose-400 dark:bg-rose-900/80 dark:text-rose-100 dark:border-rose-600'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800'
                  }`}>
                    {valMissing.length > 0 ? `${valMissing.length} Missing Fields` : 'Complete'}
                  </span>
                </div>
                {valMissing.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {valMissing.map((item, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-100 text-rose-950 dark:bg-rose-950/80 dark:text-rose-100 border border-rose-400 dark:border-rose-600 rounded-md text-xs font-mono font-semibold shadow-xs tracking-wide"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-700 dark:text-rose-300 shrink-0" />
                        <span>{item}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--color-valid)] italic flex items-center gap-1.5 py-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>All validation calculation attributes are satisfied.</span>
                  </p>
                )}
              </div>

              {noteMeta && (
                <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold text-[var(--color-ink)] block mb-0.5">
                      Additional Note
                    </span>
                    <p className="text-xs text-[var(--color-ink-muted)]">
                      {noteMeta.tooltip}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-bold font-mono border ${
                      noteMeta.isDummyClean
                        ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                        : 'bg-sky-100 text-sky-900 border-sky-300'
                    }`}
                  >
                    {noteMeta.label}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-[11px] text-[var(--color-ink-muted)] px-1 pt-1">
                <span>Last SAS Update: {formatDate(record.UPDATE_DATE)}</span>
                <span>Row Record ID: #{record.NO}</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: POLICY & CLAIM ATTRIBUTES */}
        {activeTab === 'POLICY' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] space-y-2">
              <span className="font-bold text-[var(--color-ink)] block border-b border-[var(--color-line)] pb-1 mb-2">
                {isClaim ? 'Claim & Policy Information' : 'Policy Information'}
              </span>
              <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                <span className="text-[var(--color-ink-muted)]">Policy Number:</span>
                <span className="font-mono font-semibold text-[var(--color-ink)]">{record.POLICY_NUMBER || '-'}</span>
              </div>
              {isClaim ? (
                <>
                  <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                    <span className="text-[var(--color-ink-muted)]">Claim Reference No:</span>
                    <span className="font-mono font-semibold text-[var(--color-brand)]">{record.CLAIM_NO || '-'}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                    <span className="text-[var(--color-ink-muted)]">Premium Bordereau Ref:</span>
                    <span className="font-mono text-[var(--color-ink)]">{record.REFF_BORDERO_PREMI || '-'}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                  <span className="text-[var(--color-ink-muted)]">Certificate Number:</span>
                  <span className="font-mono text-[var(--color-ink)]">{record.CERTIFICATE_NUMBER || '-'}</span>
                </div>
              )}
              <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                <span className="text-[var(--color-ink-muted)]">Policy Period:</span>
                <span className="text-[var(--color-ink)]">{formatDate(record.PERIOD_OF_INSURANCE_START)} to {formatDate(record.PERIOD_OF_INSURANCE_END)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                <span className="text-[var(--color-ink-muted)]">Underwriting Year:</span>
                <span className="font-mono text-[var(--color-ink)]">{record.UW_YEAR || record['UW YEAR'] || '-'}</span>
              </div>
              {!isClaim && (
                <>
                  <div className="flex justify-between items-center py-1 border-b border-[var(--color-line)]/50">
                    <span className="text-[var(--color-ink-muted)]">UW Year Validation (val_UW YEAR):</span>
                    {renderRuleBadgeInteractive(PREMI_VALIDATION_RULES[0])}
                  </div>
                  <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                    <span className="text-[var(--color-ink-muted)]">Treaty Period (COMM_DATE - EXP_DATE):</span>
                    <span className="font-mono text-[var(--color-ink)]">
                      {formatDate(record.COMM_DATE || record['COMM_DATE'])} to {formatDate(record.EXP_DATE || record['EXP_DATE'])}
                    </span>
                  </div>
                </>
              )}
              {(record.TREATY_CODE || record.TREATY_TYPE || record['Kategori (QS/Surplus)'] || record.TREATY_NAME || (!record.TREATY_CODE_QS && !record.TREATY_CODE_SURPLUS)) ? (
                <>
                  {(() => {
                    const tType = record.TREATY_TYPE ?? record['TREATY TYPE'] ?? record['Kategori (QS/Surplus)'] ?? '';
                    const parsed = parseStackedTreatyDisplay(record.TREATY_CODE, tType, record.TREATY_NAME);
                    const tBucket = parsed.bucket;
                    const roeIdr = record.ROE_IDR ?? record['ROE IDR'];
                    const tShare = record.TREATY_SHARE ?? record['TREATY SHARE'];
                    const tLimit = record.TREATY_LIMIT ?? record['TREATY LIMIT'];
                    const tCededLimit = record.TREATY_CEDED_LIMIT ?? record['TREATY CEDED LIMIT'];
                    const tOrLimit = record.TREATY_OR_LIMIT ?? record['TREATY OR LIMIT'];
                    return (
                      <>
                        <div className="flex justify-between items-center py-1 border-b border-[var(--color-line)]/50 gap-2">
                          <span className="text-[var(--color-ink-muted)]">Treaty Code / Type:</span>
                          <span className="inline-flex items-center gap-1.5 flex-wrap justify-end font-mono font-semibold text-[var(--color-ink)]">
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                                tBucket === 'BOTH'
                                  ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] border-[var(--color-brand-line)]'
                                  : tBucket === 'SPL'
                                  ? 'bg-[var(--color-claim-soft)] text-[var(--color-claim)] border-[var(--color-claim-line)]'
                                  : tBucket === 'QS'
                                  ? 'bg-[var(--color-premi-soft)] text-[var(--color-premi)] border-[var(--color-premi-line)]'
                                  : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border-[var(--color-line)]'
                              }`}
                            >
                              {parsed.displayType}
                            </span>
                            {parsed.isDual ? (
                              <span className="inline-flex items-center gap-1">
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--color-premi-soft)] text-[var(--color-premi)] border border-[var(--color-premi-line)]">
                                  QS: {parsed.qsCode}
                                </span>
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--color-claim-soft)] text-[var(--color-claim)] border border-[var(--color-claim-line)]">
                                  SPL: {parsed.splCode}
                                </span>
                              </span>
                            ) : (
                              <span>{parsed.rawCode || '-'}</span>
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50 gap-2">
                          <span className="text-[var(--color-ink-muted)] shrink-0">Treaty Name:</span>
                          <span className="text-[var(--color-ink)] font-medium text-right truncate max-w-[210px]" title={parsed.displayName === '-' ? '' : parsed.displayName}>
                            {parsed.displayName}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                          <span className="text-[var(--color-ink-muted)]">{isClaim ? 'Currency:' : 'Currency / ROE IDR:'}</span>
                          <span className="font-mono font-bold text-[var(--color-ink)]">
                            {record.CURRENCY || 'IDR'} {!isClaim && roeIdr != null ? `· ${formatNumber(roeIdr)}` : ''}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                          <span className="text-[var(--color-ink-muted)]">Treaty Share / Limit:</span>
                          <span className="font-mono text-[var(--color-ink)]">
                            {tShare != null ? `${formatNumber(tShare, 4)}` : '-'} / {formatNumber(tLimit)}
                          </span>
                        </div>
                        <div className="flex justify-between py-1">
                          <span className="text-[var(--color-ink-muted)]">Ceded / OR Limit:</span>
                          <span className="font-mono text-[var(--color-ink)]">
                            {formatNumber(tCededLimit)} / {formatNumber(tOrLimit)}
                          </span>
                        </div>
                      </>
                    );
                  })()}
                </>
              ) : (
                <>
                  <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                    <span className="text-[var(--color-ink-muted)]">Treaty Code QS / Surplus:</span>
                    <span className="font-mono font-semibold text-[var(--color-ink)]">
                      {[record.TREATY_CODE_QS, record.TREATY_CODE_SURPLUS].filter(Boolean).join(' / ') || '-'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-[var(--color-ink-muted)]">Currency:</span>
                    <span className="font-mono font-bold text-[var(--color-ink)]">{record.CURRENCY || 'IDR'}</span>
                  </div>
                </>
              )}
            </div>

            {isClaim ? (
              <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] space-y-2">
                <span className="font-bold text-[var(--color-ink)] block border-b border-[var(--color-line)] pb-1 mb-2">
                  Loss &amp; Treaty Details
                </span>
                <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                  <span className="text-[var(--color-ink-muted)]">Date of Loss (DOL):</span>
                  <span className="font-mono font-semibold text-[var(--color-ink)]">{formatDate(record.DATE_OF_LOSS)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                  <span className="text-[var(--color-ink-muted)]">Settled Date:</span>
                  <span className="font-mono text-[var(--color-ink)]">{formatDate(record.SETTLED_DATE)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                  <span className="text-[var(--color-ink-muted)]">Cause of Loss:</span>
                  <span className="text-[var(--color-ink)] truncate max-w-[180px]" title={record.CAUSE_OF_LOSS || record.PROXIMATE_CAUSE}>
                    {record.CAUSE_OF_LOSS || record.PROXIMATE_CAUSE || '-'}
                  </span>
                </div>
                {(() => {
                  const ccStatus = String(record.CASHCALL_STATUS ?? record['CASHCALL STATUS'] ?? '').trim();
                  const ccAmt = record.CASHCALL_AMOUNT ?? record['CASHCALL AMOUNT'];
                  const ccLim = record.CASHCALL_LIMIT ?? record['CASHCALL LIMIT'];
                  const ccNote = String(record.NOTE_CASHCALL ?? record['NOTE CASHCALL'] ?? '').trim();
                  const premiPeriod = String(
                    record.PERIODE_BORDERO_PREMIUM ?? record['PERIODE BORDERO PREMIUM'] ?? ''
                  ).trim();
                  const premiNotMatch = String(
                    record.PREMI_CLAIM_COLUMN_NOT_MATCH ?? record['PREMI CLAIM COLUMN NOT MATCH'] ?? ''
                  ).trim();
                  const isStackedClaim = Boolean(
                    record.TREATY_CODE ||
                    record.CASHCALL_STATUS !== undefined ||
                    record['CASHCALL STATUS'] !== undefined
                  );
                  if (isStackedClaim) {
                    const ccActive = ccStatus.toLowerCase().includes('cash call') && !ccStatus.toLowerCase().includes('non');
                    const isPremiNotFound = premiPeriod.toUpperCase() === 'NOT FOUND';
                    return (
                      <>
                        <div className="flex justify-between items-center py-1 border-b border-[var(--color-line)]/50">
                          <span className="text-[var(--color-ink-muted)]">Cash Call Status:</span>
                          {ccStatus && ccStatus !== 'None' ? (
                            <button
                              type="button"
                              onClick={() => onOpenCashCallModal && onOpenCashCallModal(record)}
                              title="Klik untuk melihat rincian akumulasi & komponen Cash Call"
                              className={`text-[10px] font-bold px-2 py-0.5 rounded border cursor-pointer hover:ring-2 hover:ring-amber-400/50 transition-all ${
                                ccActive
                                  ? 'bg-amber-100 text-amber-950 border-amber-400'
                                  : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border-[var(--color-line)]'
                              }`}
                            >
                              {ccStatus}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenCashCallModal && onOpenCashCallModal(record)}
                              title="Klik untuk memeriksa rincian komponen klaim lintas periode"
                              className="font-mono text-[var(--color-ink-muted)] hover:underline cursor-pointer"
                            >
                              -
                            </button>
                          )}
                        </div>
                        <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                          <span className="text-[var(--color-ink-muted)]">Cash Call Amount / Limit:</span>
                          <span className="font-mono font-semibold text-[var(--color-ink)]">
                            {formatNumber(ccAmt)} / {formatNumber(ccLim)}
                          </span>
                        </div>
                        {ccNote && (
                          <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50 gap-2">
                            <span className="text-[var(--color-ink-muted)] shrink-0">Cash Call Note:</span>
                            <span className="font-mono text-[var(--color-ink)] text-right truncate max-w-[180px]" title={ccNote}>
                              {ccNote}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between items-center py-1 border-b border-[var(--color-line)]/50 gap-2">
                          <span className="text-[var(--color-ink-muted)] shrink-0">Premi Period Match:</span>
                          {premiPeriod && premiPeriod !== '-' ? (
                            <button
                              type="button"
                              onClick={() => onOpenPremiMatchModal && onOpenPremiMatchModal(record)}
                              title="Klik untuk melihat data polis di bordero premi"
                              className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded border cursor-pointer hover:ring-2 hover:ring-emerald-400/50 transition-all ${
                                isPremiNotFound
                                  ? 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border-[var(--color-line)]'
                                  : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200 border-emerald-400'
                              }`}
                            >
                              {premiPeriod}
                            </button>
                          ) : premiNotMatch ? (
                            <button
                              type="button"
                              onClick={() => onOpenPremiMatchModal && onOpenPremiMatchModal(record)}
                              title={`Klik untuk melihat polis & mismatch: ${premiNotMatch}`}
                              className="text-[10px] font-bold font-mono px-2 py-0.5 rounded border cursor-pointer bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200"
                            >
                              Mismatch Info
                            </button>
                          ) : (
                            <span className="font-mono text-[var(--color-ink-muted)]">-</span>
                          )}
                        </div>
                        <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50 gap-2">
                          <span className="text-[var(--color-ink-muted)] shrink-0">Premi-Claim Not Match:</span>
                          <span
                            className={`font-mono text-right truncate max-w-[180px] ${
                              !premiNotMatch || premiNotMatch.toUpperCase() === 'UNKNOWN'
                                ? 'text-[var(--color-ink-muted)]'
                                : 'text-amber-700 dark:text-amber-300 font-medium'
                            }`}
                            title={premiNotMatch || '-'}
                          >
                            {premiNotMatch || '-'}
                          </span>
                        </div>
                      </>
                    );
                  }
                  return (
                    <>
                      <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                        <span className="text-[var(--color-ink-muted)]">Treaty Code QS:</span>
                        <span className="font-mono font-semibold text-[var(--color-ink)]">{record.TREATY_CODE_QS || '-'}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                        <span className="text-[var(--color-ink-muted)]">Treaty Code Surplus:</span>
                        <span className="font-mono font-semibold text-[var(--color-ink)]">{record.TREATY_CODE_SURPLUS || '-'}</span>
                      </div>
                    </>
                  );
                })()}
                <div className="flex justify-between py-1">
                  <span className="text-[var(--color-ink-muted)]">Postal Code:</span>
                  <span className="font-mono text-[var(--color-ink)]">{record.ZIP_CODE || record['ZIP CODE'] || '-'}</span>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] space-y-2">
                <span className="font-bold text-[var(--color-ink)] block border-b border-[var(--color-line)] pb-1 mb-2">
                  Location &amp; Occupation
                </span>
                <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                  <span className="text-[var(--color-ink-muted)]">Occupation Code:</span>
                  <span className="font-mono font-semibold text-[var(--color-ink)]">{record.OCCUPATION_CODE || '-'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                  <span className="text-[var(--color-ink-muted)]">Occupation Description:</span>
                  <span className="text-[var(--color-ink)] truncate max-w-[180px]">{record.OCCUPATION || '-'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                  <span className="text-[var(--color-ink-muted)]">Earthquake Zone (EQ Zone):</span>
                  <span className="font-mono text-[var(--color-ink)]">{record.EQ_ZONE ?? '-'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[var(--color-line)]/50">
                  <span className="text-[var(--color-ink-muted)]">Construction Class:</span>
                  <span className="text-[var(--color-ink)]">{record.CONSTRUCTION_CLASS || '-'}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[var(--color-ink-muted)]">Postal Code:</span>
                  <span className="font-mono text-[var(--color-ink)]">{record.ZIP_CODE || record['ZIP CODE'] || '-'}</span>
                </div>
              </div>
            )}

            <div className="col-span-full p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)]">
              <span className="text-[var(--color-ink-muted)] block mb-1">Insured Risk Address / Location:</span>
              <p className="text-xs text-[var(--color-ink)] font-medium leading-relaxed">
                {record.LOCATION || '-'}
              </p>
            </div>
          </div>
        )}

        {/* TAB 3: FINANCIALS & RISK / CLAIM SPREADING */}
        {activeTab === 'FINANCIAL' && (
          isClaim ? (
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] space-y-2">
                <span className="font-bold text-[var(--color-ink)] block border-b border-[var(--color-line)] pb-1 mb-2">
                  100% Claim Breakdown &amp; Total Incurred
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Building:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.CLAIM_100_MD_BUILDING)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Machinery:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.CLAIM_100_MACHINERY)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Stock:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.CLAIM_100_STOCK)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">TPL:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.CLAIM_100_TPL)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">BI:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.CLAIM_100_BI)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Others:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.CLAIM_100_OTHER)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Adjuster Fee:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.CLAIM_100_ADJUSTER_FEE)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-brand-soft)] border border-[var(--color-brand)]/30 rounded">
                    <span className="text-[11px] text-[var(--color-brand)] font-semibold block">Total Incurred 100%:</span>
                    <span className="font-mono font-bold text-[var(--color-brand)]">{formatNumber(record.TOTAL_INCURRED_CLAIM_100)}</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] space-y-2">
                <span className="font-bold text-[var(--color-ink)] block border-b border-[var(--color-line)] pb-1 mb-2">
                  Cedant&apos;s Share &amp; Spreading of Claim
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Cedant Share (%):</span>
                    <span className="font-mono font-semibold">{formatNumber(record.CEDANT_S_SHARE_PERCENT, 2)}%</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Cedant Share (Amount):</span>
                    <span className="font-mono font-bold">{formatNumber(record.CEDANT_S_SHARE_IN_AMOUNT)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Spreading OR:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.SPREADING_OF_CLAIM_OR)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Spreading QS:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.SPREADING_OF_CLAIM_QS)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Spreading Surplus:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.SPREADING_OF_CLAIM_SURPLUS)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Spreading Others:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.SPREADING_OF_CLAIM_OTHERS)}</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] space-y-2">
                <span className="font-bold text-[var(--color-ink)] block border-b border-[var(--color-line)] pb-1 mb-2">
                  Paid &amp; Outstanding (O/S) Claims — Reinsurance &amp; Indonesia Re Share
                </span>
                {record.TREATY_CODE ||
                record.PAID_CLAIMS_INDORE_SHARE !== undefined ||
                record.OS_CLAIMS_INDORE_SHARE !== undefined ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                      <span className="text-[11px] text-[var(--color-ink-muted)] block">Paid SOA:</span>
                      <span className="font-mono font-semibold">
                        {formatNumber(record.PAID_CLAIMS_REINS_SHARE ?? record['PAID CLAIMS REINS SHARE'])}
                      </span>
                    </div>
                    <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                      <span className="text-[11px] text-[var(--color-ink-muted)] block">O/S Reins Share:</span>
                      <span className="font-mono font-semibold">
                        {formatNumber(record.OS_CLAIMS_REINS_SHARE ?? record['OS CLAIMS REINS SHARE'])}
                      </span>
                    </div>
                    <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                      <span className="text-[11px] text-[var(--color-ink-muted)] block">Paid Indore Share:</span>
                      <span className="font-mono font-bold text-[var(--color-brand)]">
                        {formatNumber(record.PAID_CLAIMS_INDORE_SHARE ?? record['PAID CLAIMS INDORE SHARE'])}
                      </span>
                    </div>
                    <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                      <span className="text-[11px] text-[var(--color-ink-muted)] block">O/S Indore Share:</span>
                      <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                        {formatNumber(record.OS_CLAIMS_INDORE_SHARE ?? record['OS CLAIMS INDORE SHARE'])}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                      <span className="text-[11px] text-[var(--color-ink-muted)] block">Paid SOA QS:</span>
                      <span className="font-mono font-semibold">{formatNumber(record.PAID_CLAIMS_REINS_SHARE_QS)}</span>
                    </div>
                    <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                      <span className="text-[11px] text-[var(--color-ink-muted)] block">O/S Reins QS:</span>
                      <span className="font-mono font-semibold">{formatNumber(record.OS_CLAIMS_REINS_SHARE_QS)}</span>
                    </div>
                    <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                      <span className="text-[11px] text-[var(--color-ink-muted)] block">Paid SOA Surplus:</span>
                      <span className="font-mono font-semibold">{formatNumber(record.PAID_CLAIMS_REINS_SHARE_SPL)}</span>
                    </div>
                    <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                      <span className="text-[11px] text-[var(--color-ink-muted)] block">O/S Reins Surplus:</span>
                      <span className="font-mono font-semibold">{formatNumber(record.OS_CLAIMS_REINS_SHARE_SPL)}</span>
                    </div>
                    <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                      <span className="text-[11px] text-[var(--color-ink-muted)] block">Paid Indore Share QS:</span>
                      <span className="font-mono font-bold text-[var(--color-brand)]">{formatNumber(record.PAID_CLAIMS_INDORE_SHARE_QS)}</span>
                    </div>
                    <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                      <span className="text-[11px] text-[var(--color-ink-muted)] block">O/S Indore Share QS:</span>
                      <span className="font-mono font-bold text-[var(--color-brand)]">{formatNumber(record.OS_CLAIMS_INDORE_SHARE_QS)}</span>
                    </div>
                    <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                      <span className="text-[11px] text-[var(--color-ink-muted)] block">Paid Indore Share SPL:</span>
                      <span className="font-mono font-bold text-[var(--color-brand)]">{formatNumber(record.PAID_CLAIMS_INDORE_SHARE_SPL)}</span>
                    </div>
                    <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                      <span className="text-[11px] text-[var(--color-ink-muted)] block">O/S Indore Share SPL:</span>
                      <span className="font-mono font-bold text-[var(--color-brand)]">{formatNumber(record.OS_CLAIMS_INDORE_SHARE_SPL)}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] space-y-2">
                <span className="font-bold text-[var(--color-ink)] block border-b border-[var(--color-line)] pb-1 mb-2">
                  Sum Insured Breakdown
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Building:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.BREAKDOWN_OF_SI_MD_BUILDING)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Machinery:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.BREAKDOWN_OF_SI_MACHINERY)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Stock:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.BREAKDOWN_OF_SI_STOCK)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">TPL:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.BREAKDOWN_OF_SI_TPL)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">BI:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.BREAKDOWN_OF_SI_BI)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Others:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.BREAKDOWN_OF_SI_OTHER)}</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] space-y-2">
                <span className="font-bold text-[var(--color-ink)] block border-b border-[var(--color-line)] pb-1 mb-2">
                  Spreading of Risk
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">OR:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.SPREADING_OF_RISK_OR)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">QS:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.SPREADING_OF_RISK_QS)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Surplus:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.SPREADING_OF_RISK_SURPLUS)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Others:</span>
                    <span className="font-mono font-semibold">{formatNumber(record.SPREADING_OF_RISK_OTHERS)}</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] space-y-2">
                <span className="font-bold text-[var(--color-ink)] block border-b border-[var(--color-line)] pb-1 mb-2">
                  Premium &amp; Reinsurance Cession
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">100% Premium:</span>
                    <span className="font-mono font-bold">{formatNumber(record._100_PCNT_PREMIUM)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Gross Rate (%):</span>
                    <span className="font-mono">{formatNumber(record.PREMIUM_GROSS_RATE, 4)}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">100% Ceded Premium:</span>
                    <span className="font-mono">{formatNumber(record._100_CEDED_PREMIUM ?? record['PREMIUM 100% CEDED PREMIUM'])}</span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">100% Ceded Prem (Calc):</span>
                    <span className="font-mono">{formatNumber(record.PREMI_100_CEDED_PREMIUM_CALC ?? record['PREMI 100% CEDED PREMIUM CALC'])}</span>
                  </div>
                  {record.PREMIUM_INDORE_SHARE !== undefined || record['PREMIUM INDORE SHARE'] !== undefined || (!record.PREMIUM_INDORE_SHARE_QS && !record.PREMIUM_INDORE_SHARE_SURPLUS) ? (
                    <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                      <span className="text-[11px] text-[var(--color-ink-muted)] block">Indonesia Re Share:</span>
                      <span
                        className={`font-mono font-semibold ${
                          Number(record.PREMIUM_INDORE_SHARE ?? record['PREMIUM INDORE SHARE'] ?? 0) < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-[var(--color-brand)]'
                        }`}
                      >
                        {formatNumber(record.PREMIUM_INDORE_SHARE ?? record['PREMIUM INDORE SHARE'])}
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                        <span className="text-[11px] text-[var(--color-ink-muted)] block">Indonesia Re QS Share:</span>
                        <span className="font-mono font-semibold text-[var(--color-brand)]">{formatNumber(record.PREMIUM_INDORE_SHARE_QS)}</span>
                      </div>
                      <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                        <span className="text-[11px] text-[var(--color-ink-muted)] block">Indonesia Re Surplus Share:</span>
                        <span className="font-mono font-semibold text-[var(--color-brand)]">{formatNumber(record.PREMIUM_INDORE_SHARE_SURPLUS)}</span>
                      </div>
                    </>
                  )}
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Indonesia Re Share (Calc):</span>
                    <span
                      className={`font-mono font-semibold ${
                        Number(record.PREMIUM_INDORE_SHARE_CALC ?? record['PREMIUM INDORE SHARE CALC'] ?? 0) < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-[var(--color-brand)]'
                      }`}
                    >
                      {formatNumber(record.PREMIUM_INDORE_SHARE_CALC ?? record['PREMIUM INDORE SHARE CALC'])}
                    </span>
                  </div>
                  <div className="p-2 bg-[var(--color-surface-sunken)] rounded">
                    <span className="text-[11px] text-[var(--color-ink-muted)] block">Cedant Share (%):</span>
                    <span className="font-mono">{(Number(record.CEDANT_S_SHARE_PCNT || 0) * 100).toFixed(2)}%</span>
                  </div>
                </div>
              </div>
            </div>
          )
        )}

        {/* Modal Close Button */}
        <div className="flex justify-end pt-3 border-t border-[var(--color-line)]">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}
