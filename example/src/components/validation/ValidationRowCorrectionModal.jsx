import { useState, useMemo, useEffect, useRef } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Edit3,
  RotateCcw,
  Save,
  Search,
  Sparkles,
} from 'lucide-react';
import { Modal, Badge, Button } from '../ui';
import {
  applyValidationCorrections,
  resetValidationCorrections,
  getMasterTreaties,
} from '../../api/borderoApi';
import { buildRowCompositeIdentity, VAL_COLUMNS, CLAIM_VAL_COLUMNS } from './validationConstants';
import {
  getEditableFieldsForCategory,
  getRelatedEditableFieldsForRule,
  getFieldCorrectionMeta,
  getRowFieldValue,
  toIsoDateInput,
  previewRowCorrectionEvaluation,
} from '../../utils/validationRuleDiagnostics';

const PRESET_REASONS = [
  'Koreksi Treaty Code sesuai kontrak master treaty (clickhouse.treaty)',
  'Konfirmasi Ceding Company — koreksi tanggal POI / UW Year',
  'Konfirmasi Ceding Company — koreksi Breakdown SI / TSI',
  'Konfirmasi Ceding Company — penyesuaian Spreading / Share',
  'Data endorsement / pembetulan administrasi polis',
];

function normValToken(val) {
  const s = String(val ?? '').trim().toUpperCase();
  if (s === 'VALID' || s === '1' || s === 'TRUE' || s === 'PASSED') return 'VALID';
  if (s === 'INVALID' || s === 'ERROR' || s === '0' || s === 'FALSE' || s === 'FAILED') return 'INVALID';
  return '-';
}

export default function ValidationRowCorrectionModal({
  isOpen,
  onClose,
  row,
  focusRuleKey = null,
  category = 'PREMI',
  onSuccess,
}) {
  const cat = String(category || 'PREMI').toUpperCase() === 'KLAIM' ? 'KLAIM' : 'PREMI';
  const allEditableFields = useMemo(() => getEditableFieldsForCategory(cat), [cat]);

  const [draftValues, setDraftValues] = useState({});
  const [showAllFields, setShowAllFields] = useState(false);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [masterTreaties, setMasterTreaties] = useState([]);
  const [treatiesLoading, setTreatiesLoading] = useState(false);
  const [treatySearch, setTreatySearch] = useState('');
  const [treatyDropdownOpen, setTreatyDropdownOpen] = useState(false);
  const treatyComboRef = useRef(null);

  useEffect(() => {
    if (!isOpen || !row) return;
    const init = {};
    allEditableFields.forEach((def) => {
      const val = getRowFieldValue(row, def.key);
      if (def.type === 'date') {
        init[def.key] = toIsoDateInput(val);
      } else if (def.type === 'integer') {
        init[def.key] = val != null && val !== '' ? String(Math.round(Number(val))) : '';
      } else {
        init[def.key] = val != null ? String(val) : '';
      }
    });
    const timer = setTimeout(() => {
      setDraftValues(init);
      setShowAllFields(false);
      setReason('');
      setErrorMsg('');
      setTreatySearch('');
      setTreatyDropdownOpen(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [isOpen, row, allEditableFields]);

  useEffect(() => {
    const cedCode = String(row?.CEDANT_CODE || '').trim();
    if (!isOpen || !row || !cedCode) return;
    let ignore = false;
    Promise.resolve().then(async () => {
      if (ignore) return;
      setTreatiesLoading(true);
      try {
        const res = await getMasterTreaties(cedCode, String(row?.COB || 'FIRE').trim() || 'FIRE');
        if (!ignore && res?.status === 'success') {
          setMasterTreaties(Array.isArray(res.items) ? res.items : []);
        }
      } catch {
        if (!ignore) {
          setMasterTreaties([]);
        }
      } finally {
        if (!ignore) {
          setTreatiesLoading(false);
        }
      }
    });
    return () => {
      ignore = true;
    };
  }, [isOpen, row]);

  useEffect(() => {
    if (!treatyDropdownOpen) return;
    const handleOutside = (e) => {
      if (treatyComboRef.current && !treatyComboRef.current.contains(e.target)) {
        setTreatyDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [treatyDropdownOpen]);

  const ruleCols = cat === 'KLAIM' ? CLAIM_VAL_COLUMNS : VAL_COLUMNS;

  const invalidRuleCols = useMemo(() => {
    if (!row) return [];
    return ruleCols.filter((c) => normValToken(row[c.key] ?? row[c.dbKey]) === 'INVALID');
  }, [row, ruleCols]);

  const prioritizedFieldKeys = useMemo(() => {
    const set = new Set(['TREATY_CODE']);
    if (focusRuleKey) {
      getRelatedEditableFieldsForRule(focusRuleKey, cat).forEach((k) => set.add(k));
    }
    invalidRuleCols.forEach((rc) => {
      getRelatedEditableFieldsForRule(rc.dbKey, cat).forEach((k) => set.add(k));
    });
    if (row?.corrected_fields) {
      Object.keys(row.corrected_fields).forEach((k) => set.add(k));
    }
    if (set.size <= 1) {
      ['PERIOD OF INSURANCE START', 'PERIOD OF INSURANCE END', 'UW YEAR', '100% TSI'].forEach((k) => set.add(k));
    }
    return set;
  }, [focusRuleKey, invalidRuleCols, cat, row]);

  const filteredMasterTreaties = useMemo(() => {
    const q = treatySearch.trim().toLowerCase();
    if (!q) return masterTreaties;
    return masterTreaties.filter((t) => {
      const hay = `${t.treaty_code || ''} ${t.treaty_name || ''} ${t.treaty_type || ''} ${t.uw_year || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [masterTreaties, treatySearch]);

  const visibleFields = useMemo(() => {
    if (showAllFields) return allEditableFields;
    return allEditableFields.filter((f) => prioritizedFieldKeys.has(f.key));
  }, [showAllFields, allEditableFields, prioritizedFieldKeys]);

  const modifiedFieldsPayload = useMemo(() => {
    if (!row) return [];
    const list = [];
    allEditableFields.forEach((def) => {
      const currentDraft = draftValues[def.key] ?? '';
      const rawCurrent = getRowFieldValue(row, def.key);
      const origCorrMeta = getFieldCorrectionMeta(row, def.key);
      const compareBaseline =
        def.type === 'date'
          ? toIsoDateInput(rawCurrent)
          : def.type === 'integer' && rawCurrent != null && rawCurrent !== ''
          ? String(Math.round(Number(rawCurrent)))
          : rawCurrent != null
          ? String(rawCurrent)
          : '';
      if (String(currentDraft).trim() !== String(compareBaseline).trim() && String(currentDraft).trim() !== '') {
        list.push({
          def,
          originalValueForDb: origCorrMeta?.original_value ?? (compareBaseline || null),
          correctedValue: String(currentDraft).trim(),
        });
      }
    });
    return list;
  }, [row, allEditableFields, draftValues]);

  const livePreview = useMemo(() => {
    if (!row) return { changedRules: [] };
    return previewRowCorrectionEvaluation(row, draftValues, cat);
  }, [row, draftValues, cat]);

  if (!isOpen || !row) return null;

  const hasAnySavedCorrection = Boolean(row.corrected_fields && Object.keys(row.corrected_fields).length > 0);
  const rowId = buildRowCompositeIdentity(row, cat);

  const handleSave = async () => {
    if (modifiedFieldsPayload.length === 0) {
      setErrorMsg('No field values have been modified yet.');
      return;
    }
    if (!reason.trim()) {
      setErrorMsg('Correction reason is required before saving.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      const items = modifiedFieldsPayload.map((m) => ({
        ...rowId,
        field_name: m.def.key,
        original_value: m.originalValueForDb,
        corrected_value: m.correctedValue,
        reason: reason.trim(),
      }));
      await applyValidationCorrections({
        category: cat,
        reason: reason.trim(),
        items,
      });
      if (onSuccess) {
        await onSuccess({
          type: 'apply',
          count: items.length,
        });
      }
      onClose();
    } catch (err) {
      const detail = err?.response?.data?.detail || err?.message || 'Gagal menyimpan koreksi data IPR.';
      setErrorMsg(String(detail));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetField = async (fieldKey) => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      await resetValidationCorrections({
        category: cat,
        items: [{ ...rowId, field_name: fieldKey }],
      });
      if (onSuccess) {
        await onSuccess({ type: 'reset', fieldKey });
      }
      onClose();
    } catch (err) {
      setErrorMsg(String(err?.response?.data?.detail || 'Gagal mereset field.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAllRow = async () => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      await resetValidationCorrections({
        category: cat,
        items: [{ ...rowId }],
      });
      if (onSuccess) {
        await onSuccess({ type: 'reset_row' });
      }
      onClose();
    } catch (err) {
      setErrorMsg(String(err?.response?.data?.detail || 'Gagal mereset koreksi baris ini.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2.5 flex-wrap">
          <Edit3 className="w-4 h-4 text-indigo-600" />
          <span>IPR Data Correction (Non-Destructive)</span>
          <Badge tone="neutral">{cat}</Badge>
          {hasAnySavedCorrection && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-900 border border-indigo-300">
              User Corrected
            </span>
          )}
        </div>
      }
      description={`Changes are stored in separate working table (bordero_ipr_correction) without altering raw SAS data · Cedant ${rowId.cedant_code} · ${rowId.period} · Policy ${rowId.policy_number || '-'}`}
      maxWidth="max-w-4xl"
      footer={
        <div className="w-full flex items-center justify-between gap-2 flex-wrap">
          <div>
            {hasAnySavedCorrection && (
              <Button
                variant="secondary"
                size="sm"
                icon={RotateCcw}
                disabled={submitting}
                onClick={handleResetAllRow}
              >
                Reset All to SAS Values
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Save}
              loading={submitting}
              disabled={submitting || modifiedFieldsPayload.length === 0}
              onClick={handleSave}
            >
              Save Correction ({modifiedFieldsPayload.length} Fields)
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Summary of Detected INVALID Rules */}
        <div className="p-3 rounded-[var(--radius-surface)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-bold text-[var(--color-ink)] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>
                {invalidRuleCols.length > 0
                  ? `${invalidRuleCols.length} INVALID Rules Detected on This Row:`
                  : 'All primary rules are currently VALID (fields can still be edited if needed).'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setShowAllFields((v) => !v)}
              className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              {showAllFields
                ? 'Show Anomaly-Related Fields Only'
                : `Show All Editable IPR Fields (${allEditableFields.length})`}
            </button>
          </div>
          {invalidRuleCols.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {invalidRuleCols.map((rc) => (
                <span
                  key={rc.dbKey}
                  className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                    focusRuleKey === rc.dbKey
                      ? 'bg-rose-600 text-white border-rose-700'
                      : 'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200 border-rose-300 dark:border-rose-800'
                  }`}
                >
                  {rc.label}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Structured Field Editor Form */}
        <div className="border border-[var(--color-line)] rounded-[var(--radius-surface)] divide-y divide-[var(--color-line)]">
          <div className="px-3.5 py-2 bg-[var(--color-surface-sunken)] grid grid-cols-12 gap-2 text-[10px] font-bold uppercase text-[var(--color-ink-muted)]">
            <div className="col-span-4">IPR Field</div>
            <div className="col-span-3">Original Value (SAS)</div>
            <div className="col-span-5">Corrected Value</div>
          </div>

          {visibleFields.map((def) => {
            const savedMeta = getFieldCorrectionMeta(row, def.key);
            const rawCurrent = getRowFieldValue(row, def.key);
            const origDisplay = savedMeta?.original_value ?? (
              def.type === 'date' ? toIsoDateInput(rawCurrent) : rawCurrent != null ? String(rawCurrent) : ''
            );
            const isPrioritized = prioritizedFieldKeys.has(def.key);

            return (
              <div
                key={def.key}
                className={`px-3.5 py-2.5 grid grid-cols-12 gap-3 items-center ${
                  savedMeta ? 'bg-indigo-50/50 dark:bg-indigo-950/20' : ''
                }`}
              >
                <div className="col-span-12 sm:col-span-4">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-[var(--color-ink)]">{def.label}</span>
                    {isPrioritized && (
                      <span className="px-1.5 py-0 rounded bg-amber-100 text-amber-900 text-[9px] font-bold">
                        Related
                      </span>
                    )}
                    {savedMeta && (
                      <span className="px-1.5 py-0 rounded bg-indigo-100 text-indigo-900 text-[9px] font-bold">
                        Edited
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-[var(--color-ink-muted)] block">{def.key}</span>
                </div>

                <div className="col-span-5 sm:col-span-3">
                  <div className="px-2 py-1.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] font-mono text-[11px] text-[var(--color-ink-muted)] truncate" title={origDisplay || '(empty)'}>
                    {origDisplay || '(empty)'}
                  </div>
                </div>

                <div className="col-span-7 sm:col-span-5 flex items-center gap-1.5">
                  {def.type === 'treaty_code' ? (
                    <div className="relative flex-1" ref={treatyComboRef}>
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={draftValues[def.key] ?? ''}
                          onFocus={() => setTreatyDropdownOpen(true)}
                          onChange={(e) => {
                            const val = e.target.value.toUpperCase();
                            setDraftValues((prev) => ({ ...prev, [def.key]: val }));
                            setTreatySearch(val);
                            setTreatyDropdownOpen(true);
                          }}
                          placeholder="Select or type Treaty Code..."
                          className="flex-1 px-2.5 py-1.5 rounded border border-[var(--color-line)] bg-[var(--color-surface)] font-mono text-xs text-[var(--color-ink)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setTreatySearch('');
                            setTreatyDropdownOpen((v) => !v);
                          }}
                          title="Browse master treaties from clickhouse.treaty"
                          className="p-1.5 rounded border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:text-indigo-600 cursor-pointer shrink-0"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {treatyDropdownOpen && (
                        <div className="absolute z-50 left-0 right-0 mt-1 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg shadow-xl max-h-64 flex flex-col overflow-hidden">
                          <div className="p-1.5 border-b border-[var(--color-line)] bg-[var(--color-surface-sunken)] flex items-center gap-1.5">
                            <Search className="w-3.5 h-3.5 text-[var(--color-ink-muted)] shrink-0" />
                            <input
                              type="text"
                              value={treatySearch}
                              onChange={(e) => setTreatySearch(e.target.value)}
                              placeholder="Cari kode, nama treaty, atau UW Year..."
                              className="w-full bg-transparent text-[11px] font-mono text-[var(--color-ink)] focus:outline-none"
                            />
                          </div>
                          <div className="overflow-y-auto divide-y divide-[var(--color-line)]/60">
                            {treatiesLoading ? (
                              <div className="p-3 text-center text-[11px] text-[var(--color-ink-muted)]">
                                Memuat daftar master clickhouse.treaty...
                              </div>
                            ) : filteredMasterTreaties.length === 0 ? (
                              <div className="p-3 text-center text-[11px] text-[var(--color-ink-muted)]">
                                Tidak ada treaty master yang cocok ({masterTreaties.length} tersedia).
                              </div>
                            ) : (
                              filteredMasterTreaties.map((t) => (
                                <button
                                  key={t.treaty_code}
                                  type="button"
                                  onClick={() => {
                                    setDraftValues((prev) => ({ ...prev, [def.key]: t.treaty_code }));
                                    setTreatyDropdownOpen(false);
                                    setTreatySearch('');
                                  }}
                                  className={`w-full text-left px-2.5 py-2 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer ${
                                    String(draftValues[def.key] || '').trim().toUpperCase() === t.treaty_code
                                      ? 'bg-indigo-50/80 dark:bg-indigo-950/30'
                                      : ''
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono font-bold text-xs text-[var(--color-ink)]">
                                      {t.treaty_code}
                                    </span>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <span
                                        className={`px-1.5 py-0 rounded text-[9px] font-bold border ${
                                          t.treaty_bucket === 'SPL'
                                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                            : t.treaty_bucket === 'QS'
                                            ? 'bg-sky-100 text-sky-900 border-sky-300'
                                            : 'bg-slate-100 text-slate-700 border-slate-300'
                                        }`}
                                      >
                                        {t.treaty_type}
                                      </span>
                                      {t.uw_year && (
                                        <span className="px-1.5 py-0 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] font-mono text-[9px] font-bold text-[var(--color-ink-muted)]">
                                          UW {t.uw_year}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  {t.treaty_name && (
                                    <span className="text-[10px] text-[var(--color-ink-muted)] block truncate mt-0.5">
                                      {t.treaty_name}
                                      {t.broker_label ? ` · ${t.broker_label}` : ''}
                                    </span>
                                  )}
                                </button>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <input
                      type={def.type === 'date' ? 'date' : def.type === 'text' ? 'text' : 'number'}
                      step={def.type === 'integer' ? '1' : def.type === 'number' ? 'any' : undefined}
                      value={draftValues[def.key] ?? ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftValues((prev) => ({ ...prev, [def.key]: val }));
                      }}
                      placeholder={`Enter ${def.label}...`}
                      className="flex-1 px-2.5 py-1.5 rounded border border-[var(--color-line)] bg-[var(--color-surface)] font-mono text-xs text-[var(--color-ink)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                    />
                  )}
                  {savedMeta && (
                    <button
                      type="button"
                      onClick={() => handleResetField(def.key)}
                      disabled={submitting}
                      title={`Reset ${def.label} to original SAS value (${savedMeta.original_value || 'empty'})`}
                      className="p-1.5 rounded border border-[var(--color-line)] text-[var(--color-ink-muted)] hover:text-rose-600 hover:border-rose-300 cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Client-Side Validation Re-Evaluation Preview */}
        {livePreview.changedRules.length > 0 && (
          <div className="p-3 rounded-[var(--radius-surface)] bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-300 dark:border-indigo-800 space-y-2">
            <span className="font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Live Validation Re-Evaluation Preview</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {livePreview.changedRules.map((cr) => (
                <div
                  key={cr.ruleKey}
                  className="p-2 rounded bg-[var(--color-surface)] border border-indigo-200 dark:border-indigo-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-[11px] text-[var(--color-ink)] block truncate">
                      {cr.ruleLabel}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--color-ink-muted)] truncate block">
                      {cr.detailText}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 font-mono text-[10px] font-bold">
                    <span
                      className={
                        cr.prevStatus === 'VALID'
                          ? 'text-emerald-700'
                          : cr.prevStatus === 'INVALID'
                          ? 'text-rose-700'
                          : 'text-[var(--color-ink-muted)]'
                      }
                    >
                      {cr.prevStatus}
                    </span>
                    <ArrowRight className="w-3 h-3 text-[var(--color-ink-muted)]" />
                    <span
                      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded ${
                        cr.newStatus === 'VALID'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-rose-100 text-rose-800 border border-rose-300'
                      }`}
                    >
                      {cr.newStatus === 'VALID' && <CheckCircle2 className="w-2.5 h-2.5" />}
                      <span>{cr.newStatus}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Correction Reason (Required) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label className="font-bold text-[var(--color-ink)]">
              Correction Reason <span className="text-rose-600">*</span>
            </label>
            <div className="flex flex-wrap gap-1">
              {PRESET_REASONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setReason(preset)}
                  className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--color-surface-sunken)] hover:bg-indigo-100 dark:hover:bg-indigo-950/60 border border-[var(--color-line)] text-[var(--color-ink-muted)] hover:text-indigo-700 transition-colors cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain the basis for this IPR data correction (e.g., cedant confirmation email date xx, period typo, etc.)..."
            className="w-full px-3 py-2 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] text-xs text-[var(--color-ink)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded bg-rose-50 dark:bg-rose-950/40 border border-rose-300 text-rose-800 dark:text-rose-200 text-xs font-medium">
            {errorMsg}
          </div>
        )}
      </div>
    </Modal>
  );
}
