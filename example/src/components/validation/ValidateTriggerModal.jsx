import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Play,
  AlertCircle,
  Loader2,
  Building2,
  Flame,
  FileText,
  ShieldCheck,
  CheckCircle2,
  Save,
  Layers,
  Sparkles,
  Download,
  Table2,
} from 'lucide-react';
import { useValidationJob } from '../../context/ValidationJobContext';
import {
  getValidationTreatyOptions,
  saveValidationTreatyOptions,
  exportValidationTreatyOptions,
} from '../../api/borderoApi';
import CedantSearchSelect from '../ui/CedantSearchSelect';
import { Badge, Button, IconButton } from '../ui';

const CEDANT_OPTIONS = [
  {
    code: 'LT043',
    comp_code: 'LT043',
    name: 'PT ASURANSI TRIPAKARTA',
    label: 'LT043 - PT ASURANSI TRIPAKARTA',
    jobPathPremi: '/Public/Treaty RU/Bordero Premi Fire Tripakarta',
    jobPathKlaim: '/Public/Treaty RU/Bordero Klaim Fire Tripakarta',
    sasReady: true,
    desc: 'Validation pipeline ready — Fire Bordereau Tripakarta (Direct per UW Year)',
  },
  {
    code: 'LC011',
    comp_code: 'LC011',
    name: 'PT. ASURANSI CENTRAL ASIA',
    label: 'LC011 - PT. ASURANSI CENTRAL ASIA (ACA)',
    jobPathPremi: '/Public/Treaty RU/Bordero Premi Fire Aca',
    jobPathKlaim: '/Public/Treaty RU/Bordero Klaim Fire Aca',
    sasReady: true,
    desc: 'Validation pipeline ready — Fire Bordereau ACA (Discriminator: treaty_type)',
  },
  {
    code: 'LC019',
    comp_code: 'LC019',
    name: 'PT ASURANSI CANDI UTAMA',
    label: 'LC019 - PT ASURANSI CANDI UTAMA',
    jobPathPremi: '/Public/Treaty RU/Bordero Premi Fire CandiUtama',
    jobPathKlaim: '/Public/Treaty RU/Bordero Klaim Fire CandiUtama',
    sasReady: true,
    desc: 'Validation pipeline ready — Fire Bordereau Candi Utama (Direct per UW Year)',
  },
  {
    code: 'LB039',
    comp_code: 'LB039',
    name: 'PT. ASURANSI BUANA INDEPENDENT',
    label: 'LB039 - PT. ASURANSI BUANA INDEPENDENT',
    jobPathPremi: '/Public/Treaty RU/Bordero Premi Fire BuanaIndependent',
    jobPathKlaim: '/Public/Treaty RU/Bordero Klaim Fire BuanaIndependent',
    sasReady: true,
    desc: 'Validation pipeline ready — Fire Bordereau Buana Independent (Discriminator: treaty_type)',
  },
  {
    code: 'LW001',
    comp_code: 'LW001',
    name: 'PT.ASURANSI WAHANA TATA',
    label: 'LW001 - PT.ASURANSI WAHANA TATA',
    jobPathPremi: '/Public/Treaty RU/Bordero Premi Fire WahanaTata',
    jobPathKlaim: '/Public/Treaty RU/Bordero Klaim Fire WahanaTata',
    sasReady: true,
    desc: 'Validation pipeline ready — Fire Bordereau Wahana Tata (Discriminator: treaty_type)',
  },
  {
    code: 'LY005',
    comp_code: 'LY005',
    name: 'PT SOMPO INSURANCE INDONESIA',
    label: 'LY005 - PT SOMPO INSURANCE INDONESIA',
    jobPathPremi: '/Public/Treaty RU/Bordero Premi Fire Sompo',
    jobPathKlaim: '/Public/Treaty RU/Bordero Klaim Fire Sompo',
    sasReady: true,
    desc: 'Validation pipeline ready — Fire Bordereau Sompo Insurance',
  },
  {
    code: 'LA029',
    comp_code: 'LA029',
    name: 'ALLIANZ UTAMA',
    label: 'LA029 - ALLIANZ UTAMA',
    jobPathPremi: '/Public/Treaty RU/Bordero Premi Fire Allianz',
    jobPathKlaim: '/Public/Treaty RU/Bordero Klaim Fire Allianz',
    sasReady: true,
    desc: 'Validation pipeline ready — Fire Bordereau Allianz Utama',
  },
  {
    code: 'LC097',
    comp_code: 'LC097',
    name: 'PT. CHINA TAIPING EX CHINA INS',
    label: 'LC097 - PT. CHINA TAIPING EX CHINA INS',
    jobPathPremi: '/Public/Treaty RU/Bordero Premi Fire ChinaIns',
    jobPathKlaim: '/Public/Treaty RU/Bordero Klaim Fire ChinaIns',
    sasReady: true,
    desc: 'Validation pipeline ready — Fire Bordereau China Taiping (Discriminator: tty_sect_id)',
  },
  {
    code: 'LT031',
    comp_code: 'LT031',
    name: 'PT.ASURANSI TOKIO MARINE INDONESIA',
    label: 'LT031 - PT.ASURANSI TOKIO MARINE INDONESIA',
    jobPathPremi: '/Public/Treaty RU/Bordero Premi Fire Tokio',
    jobPathKlaim: '/Public/Treaty RU/Bordero Klaim Fire Tokio',
    sasReady: true,
    desc: 'Validation pipeline ready — Fire Bordereau Tokio Marine',
  },
  {
    code: 'LL027',
    comp_code: 'LL027',
    name: 'PT LIPPO GENERAL INSURANCE',
    label: 'LL027 - PT LIPPO GENERAL INSURANCE',
    jobPathPremi: '/Public/Treaty RU/Bordero Premi Fire Lippo',
    jobPathKlaim: '/Public/Treaty RU/Bordero Klaim Fire Lippo',
    sasReady: true,
    desc: 'Validation pipeline ready — Fire Bordereau Lippo General Insurance',
  },
  {
    code: 'LB025',
    comp_code: 'LB025',
    name: 'PT. ASURANSI BINTANG',
    label: 'LB025 - PT. ASURANSI BINTANG',
    jobPathPremi: '/Public/Treaty RU/Bordero Premi Fire Bintang',
    jobPathKlaim: '/Public/Treaty RU/Bordero Klaim Fire Bintang',
    sasReady: true,
    desc: 'Validation pipeline ready — Fire Bordereau Asuransi Bintang',
  },
  {
    code: 'LA053',
    comp_code: 'LA053',
    name: 'PT. ASURANSI ASEI INDONESIA',
    label: 'LA053 - PT. ASURANSI ASEI INDONESIA (ASEI)',
    jobPathPremi: '/Public/Treaty RU/Bordero Premi Fire Asei',
    jobPathKlaim: '/Public/Treaty RU/Bordero Klaim Fire Asei',
    sasReady: true,
    desc: 'Validation pipeline ready — Fire Bordereau Asuransi Asei Indonesia (Broker-Aware)',
  },
  {
    code: 'LB073',
    comp_code: 'LB073',
    name: 'PT. ASURANSI SAHABAT ARTHA PROTEKSI (EX BESS)',
    label: 'LB073 - PT. ASURANSI SAHABAT ARTHA PROTEKSI (EX BESS)',
    jobPathPremi: '/Public/Treaty RU/Bordero Premi Fire Bess',
    jobPathKlaim: '/Public/Treaty RU/Bordero Klaim Fire Bess',
    sasReady: true,
    desc: 'Validation pipeline ready — Fire Bordereau Asuransi Sahabat Artha Proteksi (Ex Bess)',
  },
];

function formatOptionBrokerTag(opt) {
  if (!opt) return '';
  if (opt.broker_label) {
    return ` [${opt.broker_label}]`;
  }
  const bCode = String(opt.broker_code || '').trim().toUpperCase();
  if (!bCode || bCode === 'DIRCT' || bCode === 'DIRECT') {
    return ' [Direct]';
  }
  const bName = String(opt.broker_name || '').trim();
  return bName && bName !== bCode
    ? ` [Broker: ${bCode} - ${bName}]`
    : ` [Broker: ${bCode}]`;
}

function normalizeCedantCode(code) {
  if (!code || code === 'ALL') return 'LT043';
  if (code === 'LB026') return 'LB039';
  const exists = CEDANT_OPTIONS.some((c) => c.code === code);
  return exists ? code : 'LT043';
}

export default function ValidateTriggerModal({
  isOpen,
  onClose,
  defaultCedant = 'LT043',
  defaultCategory = 'PREMI',
}) {
  const { startValidation, isValidationRunning, syncActiveValidationJob } =
    useValidationJob();

  const [borderoType, setBorderoType] = useState(() =>
    String(defaultCategory || 'PREMI').toUpperCase() === 'KLAIM' ? 'KLAIM' : 'PREMI'
  );
  const [cob] = useState('FIRE');
  const [selectedCedant, setSelectedCedant] = useState(() =>
    normalizeCedantCode(defaultCedant)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [treatyLoading, setTreatyLoading] = useState(false);
  const [treatyData, setTreatyData] = useState(null);
  const [treatySelections, setTreatySelections] = useState({});
  const [determinantSelections, setDeterminantSelections] = useState({});
  const [hasUnsavedTreatyChanges, setHasUnsavedTreatyChanges] = useState(false);
  const [savingTreaty, setSavingTreaty] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    queueMicrotask(() => {
      if (defaultCedant) {
        setSelectedCedant(normalizeCedantCode(defaultCedant));
      }
      if (defaultCategory) {
        setBorderoType(
          String(defaultCategory).toUpperCase() === 'KLAIM' ? 'KLAIM' : 'PREMI'
        );
      }
    });
  }, [isOpen, defaultCedant, defaultCategory]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape' && !loading) {
          onClose?.();
        }
      };
      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        document.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, loading, onClose]);

  const fetchTreatyOptions = useCallback(async (cedantCode, categoryCode) => {
    if (!cedantCode) return;
    setTreatyLoading(true);
    setSaveSuccessMsg(null);
    setHasUnsavedTreatyChanges(false);
    try {
      const data = await getValidationTreatyOptions(cedantCode, categoryCode);
      setTreatyData(data);

      const initialYearMap = {};
      const initialDetMap = {};

      (data?.uw_years || []).forEach((yrItem) => {
        const sel = yrItem.selected || {};
        initialYearMap[yrItem.uw_year] = {
          treaty_code_qs: sel.treaty_code_qs || '',
          treaty_name_qs: sel.treaty_name_qs || '',
          treaty_code_surplus: sel.treaty_code_surplus || '',
          treaty_name_surplus: sel.treaty_name_surplus || '',
        };

        (yrItem.determinant_items || []).forEach((dItem) => {
          const key = `${yrItem.uw_year}::${dItem.determinant_value}`;
          const role = dItem.inferred_role || 'QS';
          const selectedCode =
            dItem.selected_treaty_code ||
            dItem.recommended_treaty_code ||
            (role === 'SURPLUS'
              ? dItem.treaty_code_surplus
              : dItem.treaty_code_qs) ||
            '';
          const selectedName =
            dItem.selected_treaty_name ||
            dItem.recommended_treaty_name ||
            (role === 'SURPLUS'
              ? dItem.treaty_name_surplus
              : dItem.treaty_name_qs) ||
            '';

          initialDetMap[key] = {
            determinant_value: dItem.determinant_value,
            treaty_type_role: role,
            selected_treaty_code: selectedCode,
            selected_treaty_name: selectedName,
            treaty_code_qs: role === 'QS' ? selectedCode : dItem.treaty_code_qs || '',
            treaty_name_qs: role === 'QS' ? selectedName : dItem.treaty_name_qs || '',
            treaty_code_surplus:
              role === 'SURPLUS' ? selectedCode : dItem.treaty_code_surplus || '',
            treaty_name_surplus:
              role === 'SURPLUS' ? selectedName : dItem.treaty_name_surplus || '',
          };
        });
      });

      setTreatySelections(initialYearMap);
      setDeterminantSelections(initialDetMap);
    } catch (err) {
      console.error('Failed to load treaty options:', err);
      setTreatyData(null);
    } finally {
      setTreatyLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    queueMicrotask(() => {
      fetchTreatyOptions(selectedCedant, borderoType);
    });
  }, [isOpen, selectedCedant, borderoType, fetchTreatyOptions]);

  if (!isOpen) return null;

  const currentCedantMeta =
    CEDANT_OPTIONS.find((c) => c.code === selectedCedant) || CEDANT_OPTIONS[0];
  const activeJobPath =
    borderoType === 'KLAIM'
      ? currentCedantMeta.jobPathKlaim
      : currentCedantMeta.jobPathPremi;

  const handleTreatyChange = (uwYear, type, code, optionsList) => {
    setSaveSuccessMsg(null);
    setHasUnsavedTreatyChanges(true);
    const found = (optionsList || []).find((o) => o.treaty_code === code);
    setTreatySelections((prev) => {
      const current = prev[uwYear] || {
        treaty_code_qs: '',
        treaty_name_qs: '',
        treaty_code_surplus: '',
        treaty_name_surplus: '',
      };
      if (type === 'QS') {
        return {
          ...prev,
          [uwYear]: {
            ...current,
            treaty_code_qs: code,
            treaty_name_qs: found ? found.treaty_name : '',
          },
        };
      }
      return {
        ...prev,
        [uwYear]: {
          ...current,
          treaty_code_surplus: code,
          treaty_name_surplus: found ? found.treaty_name : '',
        },
      };
    });
  };

  const handleDeterminantTreatyChange = (
    uwYear,
    detValue,
    role,
    code,
    optionsList
  ) => {
    setSaveSuccessMsg(null);
    setHasUnsavedTreatyChanges(true);
    const key = `${uwYear}::${detValue}`;
    const found = (optionsList || []).find((o) => o.treaty_code === code);
    const tName = found ? found.treaty_name : '';

    setDeterminantSelections((prev) => ({
      ...prev,
      [key]: {
        determinant_value: detValue,
        treaty_type_role: role,
        selected_treaty_code: code,
        selected_treaty_name: tName,
        treaty_code_qs: role === 'QS' ? code : '',
        treaty_name_qs: role === 'QS' ? tName : '',
        treaty_code_surplus: role === 'SURPLUS' ? code : '',
        treaty_name_surplus: role === 'SURPLUS' ? tName : '',
      },
    }));
  };

  const buildTreatySelectionsArray = () => {
    return (treatyData?.uw_years || []).map((yrObj) => {
      const yr = yrObj.uw_year;
      if (yrObj.has_determinant && (yrObj.determinant_items || []).length > 0) {
        const detItems = (yrObj.determinant_items || []).map((dItem) => {
          const key = `${yr}::${dItem.determinant_value}`;
          const sel = determinantSelections[key] || {};
          const role = sel.treaty_type_role || dItem.inferred_role || 'QS';
          const code = sel.selected_treaty_code ?? dItem.selected_treaty_code ?? '';
          const name = sel.selected_treaty_name ?? dItem.selected_treaty_name ?? '';
          return {
            determinant_value: dItem.determinant_value,
            treaty_type_role: role,
            treaty_code: code,
            treaty_name: name,
            treaty_code_qs: role === 'QS' ? code : sel.treaty_code_qs || '',
            treaty_name_qs: role === 'QS' ? name : sel.treaty_name_qs || '',
            treaty_code_surplus:
              role === 'SURPLUS' ? code : sel.treaty_code_surplus || '',
            treaty_name_surplus:
              role === 'SURPLUS' ? name : sel.treaty_name_surplus || '',
          };
        });

        return {
          uw_year: yr,
          cob_group: yrObj.cob_group || 'FIRE OR PROPERTY',
          has_determinant: true,
          determinant_column:
            yrObj.determinant_column || treatyData?.determinant_column || 'treaty_type',
          determinant_items: detItems,
        };
      }

      const sel = treatySelections[yr] || {};
      return {
        uw_year: yr,
        cob_group: yrObj.cob_group || 'FIRE OR PROPERTY',
        has_determinant: false,
        determinant_column: null,
        treaty_code_qs: sel.treaty_code_qs || '',
        treaty_name_qs: sel.treaty_name_qs || '',
        treaty_code_surplus: sel.treaty_code_surplus || '',
        treaty_name_surplus: sel.treaty_name_surplus || '',
      };
    });
  };

  const handleSaveTreatyConfig = async () => {
    if (savingTreaty || treatyLoading) return;
    setSavingTreaty(true);
    setSaveSuccessMsg(null);
    setError(null);
    try {
      const selectionsArray = buildTreatySelectionsArray();
      await saveValidationTreatyOptions({
        cedant: selectedCedant,
        cedant_name: currentCedantMeta?.name || selectedCedant,
        category: borderoType,
        selections: selectionsArray,
      });
      setHasUnsavedTreatyChanges(false);
      setSaveSuccessMsg(
        'Configuration saved. Selected treaty codes are now active for validation.'
      );
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          'Failed to save treaty configuration.'
      );
    } finally {
      setSavingTreaty(false);
    }
  };

  const handleExportExcel = async () => {
    if (exportingExcel || treatyLoading) return;
    setExportingExcel(true);
    setError(null);
    try {
      const selectionsArray = buildTreatySelectionsArray();
      if (selectionsArray.length > 0) {
        await saveValidationTreatyOptions({
          cedant: selectedCedant,
          cedant_name: currentCedantMeta?.name || selectedCedant,
          category: borderoType,
          selections: selectionsArray,
        });
        setHasUnsavedTreatyChanges(false);
      }
      await exportValidationTreatyOptions(selectedCedant, borderoType);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          'Failed to export Treaty Code mapping workbook.'
      );
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExecute = async () => {
    if (loading || isValidationRunning) return;

    setLoading(true);
    setError(null);

    try {
      const selectionsArray = buildTreatySelectionsArray();
      const payload = {
        category: borderoType,
        cob,
        cedant: selectedCedant,
        cedant_name: currentCedantMeta?.name || selectedCedant,
        job_path: activeJobPath,
        treaty_selections: selectionsArray,
      };

      await startValidation(payload, {
        cedantName: currentCedantMeta?.name || selectedCedant,
      });

      setLoading(false);
      onClose();
    } catch (err) {
      setLoading(false);
      const status = err?.response?.status;
      if (status === 409) {
        const conflictMsg =
          err?.response?.data?.detail ||
          'A validation job is currently running. Please wait until it finishes.';
        setError(conflictMsg);
        await syncActiveValidationJob();
      } else if (
        status === 401 ||
        err?.response?.data?.details?.status_code === 401
      ) {
        setError('Validation engine authentication session expired or unauthorized.');
      } else {
        setError(
          err?.response?.data?.detail ||
            err?.response?.data?.message ||
            err.message ||
            'Failed to start validation job.'
        );
      }
    }
  };

  const isLocked = loading || isValidationRunning;
  const uwYearList = treatyData?.uw_years || [];
  const hasDeterminantGlobal = Boolean(treatyData?.has_determinant);
  const determinantColumnName = treatyData?.determinant_column || '-';
  const multiOptionYearsCount = uwYearList.filter(
    (y) => y.has_multiple_options
  ).length;

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Crisp Solid-Translucent Scrim (Zero Blur) */}
      <div
        className="fixed inset-0 bg-slate-950/50 dark:bg-black/65 transition-opacity animate-in fade-in duration-150"
        onClick={() => !loading && onClose?.()}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-3xl bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl shadow-[0_20px_40px_-12px_rgba(15,23,42,0.22),0_4px_12px_-2px_rgba(15,23,42,0.08)] overflow-hidden flex flex-col max-h-[90vh] saas-popover-enter">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-line)] shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)] text-[var(--color-brand)]">
              <ShieldCheck className="w-5 h-5 text-[var(--color-brand)]" />
            </div>
            <div>
              <h2 className="text-[length:var(--text-lead)] text-[var(--color-ink)] font-semibold tracking-tight">
                Run Bordereau Validation
              </h2>
              <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">
                Configure treaty codes and execute discrepancy &amp; completeness checks
              </p>
            </div>
          </div>
          <IconButton
            label="Close dialog"
            icon={X}
            size="sm"
            onClick={onClose}
            disabled={loading}
          />
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 overflow-y-auto modal-scroll flex-1">
          {/* Bordereau Category & Business Line Selection */}
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[var(--color-ink)] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                  <span>Bordereau Category</span>
                </label>
                <div className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-ink-muted)]">
                  <Flame className="w-3.5 h-3.5 text-orange-500" />
                  <span>COB: FIRE OR PROPERTY</span>
                </div>
              </div>
              <div className="grid grid-cols-2 p-1 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-full gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setBorderoType('PREMI');
                    setError(null);
                  }}
                  disabled={isLocked}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-full text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    borderoType === 'PREMI'
                      ? 'bg-[#0556B5] text-white shadow-xs font-bold'
                      : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface)]/60'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Premium Bordereau</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBorderoType('KLAIM');
                    setError(null);
                  }}
                  disabled={isLocked}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-full text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    borderoType === 'KLAIM'
                      ? 'bg-[#17365D] text-white shadow-xs font-bold'
                      : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface)]/60'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Claims Bordereau</span>
                </button>
              </div>
            </div>

            {borderoType === 'KLAIM' && (
              <div className="p-3 rounded-[var(--radius-card)] bg-[var(--color-warning-soft)] border border-[var(--color-warning)]/30 text-[var(--color-ink)] text-xs flex items-start gap-2.5 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-[var(--color-warning)] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-[var(--color-ink)]">
                    Claims Validation Mode Active
                  </p>
                  <p className="text-[11px] leading-relaxed text-[var(--color-ink-muted)]">
                    Validation rules are configured for Treaty RU claims verification and loss spreading checks.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Cedant Selection Dropdown */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="cedant-trigger-select"
                className="text-xs font-semibold text-[var(--color-ink)] flex items-center gap-1.5"
              >
                <Building2 className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                <span>Ceding Company</span>
              </label>
              {currentCedantMeta?.sasReady && (
                <Badge tone="valid" dot>
                  Pipeline Ready
                </Badge>
              )}
            </div>
            <CedantSearchSelect
              id="cedant-trigger-select"
              value={selectedCedant}
              onChange={(code) => {
                setSelectedCedant(code);
                setError(null);
              }}
              disabled={isLocked}
              options={CEDANT_OPTIONS}
              className="w-full"
            />
            {currentCedantMeta?.desc && (
              <p className="text-[11px] text-[var(--color-ink-muted)] mt-1.5 flex items-center gap-1.5">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--color-brand)]" />
                <span>{currentCedantMeta.desc}</span>
              </p>
            )}
          </div>

          {/* Treaty Code Configuration Section */}
          <div className="rounded-[var(--radius-card)] border border-[var(--color-line)] bg-[var(--color-surface-sunken)]/70 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--color-line)] bg-[var(--color-surface-sunken)]">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[var(--color-brand)]" />
                <div>
                  <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                    Treaty Code Configuration
                  </h3>
                  <p className="text-[11px] text-[var(--color-ink-muted)]">
                    Active treaty code mapping per Underwriting Year
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral">
                  {uwYearList.length} UW {uwYearList.length === 1 ? 'Year' : 'Years'}
                </Badge>
                {multiOptionYearsCount > 0 && (
                  <Badge tone="warning">
                    {multiOptionYearsCount} Multi-Option
                  </Badge>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleExportExcel}
                  disabled={
                    isLocked || treatyLoading || exportingExcel || uwYearList.length === 0
                  }
                  loading={exportingExcel}
                  icon={Download}
                  title="Download Treaty Code mapping table as Excel (.xlsx)"
                >
                  Export Mapping
                </Button>
                <Button
                  type="button"
                  variant={hasUnsavedTreatyChanges ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={handleSaveTreatyConfig}
                  disabled={
                    isLocked || treatyLoading || savingTreaty || uwYearList.length === 0
                  }
                  loading={savingTreaty}
                  icon={Save}
                  title="Save and activate selected Treaty Codes"
                >
                  Apply Treaty Config
                </Button>
              </div>
            </div>

            {hasUnsavedTreatyChanges && !saveSuccessMsg && (
              <div className="px-4 py-2.5 bg-[var(--color-warning-soft)] border-b border-[var(--color-warning)]/30 text-[var(--color-warning)] text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  Unsaved changes — click &ldquo;Apply Treaty Config&rdquo; to save before or during validation.
                </span>
              </div>
            )}

            {!treatyLoading && treatyData && (
              <div className="px-4 py-2.5 border-b border-[var(--color-line)] bg-[var(--color-surface)] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Table2 className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0" />
                  <span className="font-medium text-[var(--color-ink-muted)]">
                    QS/Surplus Discriminator:
                  </span>
                  {hasDeterminantGlobal ? (
                    <Badge tone="warning">Present (Multi-Treaty per Key)</Badge>
                  ) : (
                    <Badge tone="neutral">None (Direct per UW Year)</Badge>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-medium text-[var(--color-ink-muted)]">
                    Discriminator Column:
                  </span>
                  <code className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-[var(--color-surface-sunken)] text-[var(--color-ink)] border border-[var(--color-line)]">
                    {hasDeterminantGlobal ? determinantColumnName : '-'}
                  </code>
                </div>
              </div>
            )}

            {saveSuccessMsg && (
              <div className="px-4 py-2.5 bg-[var(--color-valid-soft)] border-b border-[var(--color-valid)]/25 text-[var(--color-valid)] text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{saveSuccessMsg}</span>
              </div>
            )}

            <div className="p-3.5">
              {treatyLoading ? (
                <div className="py-8 flex flex-col items-center justify-center gap-2 text-[var(--color-ink-muted)]">
                  <Loader2 className="w-5 h-5 animate-spin text-[var(--color-brand)]" />
                  <span className="text-xs font-medium">
                    Loading Underwriting Years &amp; treaty options...
                  </span>
                </div>
              ) : uwYearList.length === 0 ? (
                <div className="py-6 text-center text-xs font-medium text-[var(--color-ink-muted)]">
                  No Fire/Property treaty options found for {selectedCedant}.
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto pr-1 space-y-3">
                  {uwYearList.map((yrObj) => {
                    const yr = yrObj.uw_year;
                    const yrHasDeterminant =
                      Boolean(yrObj.has_determinant) &&
                      (yrObj.determinant_items || []).length > 0;
                    const detItems = yrObj.determinant_items || [];
                    const currentSel = treatySelections[yr] || {
                      treaty_code_qs: '',
                      treaty_name_qs: '',
                      treaty_code_surplus: '',
                      treaty_name_surplus: '',
                    };
                    const qsOptions = yrObj.qs_options || [];
                    const splOptions = yrObj.surplus_options || [];
                    const totalCombos = (yrObj.combinations || []).length;

                    return (
                      <div
                        key={yr}
                        className="p-3.5 rounded-[var(--radius-card)] border border-[var(--color-line)] bg-[var(--color-surface)] shadow-2xs space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="klaim">UW Year {yr}</Badge>
                            {yrHasDeterminant ? (
                              <Badge tone="warning" icon={Sparkles}>
                                {detItems.length} Keys ({yrObj.determinant_column})
                              </Badge>
                            ) : (
                              yrObj.has_multiple_options && (
                                <Badge tone="warning" icon={Sparkles}>
                                  Multiple Options ({totalCombos} pairs)
                                </Badge>
                              )
                            )}
                          </div>

                          <Badge tone="valid" dot>
                            Active Selection
                          </Badge>
                        </div>

                        {yrHasDeterminant ? (
                          <div className="overflow-x-auto rounded-[var(--radius-control)] border border-[var(--color-line)]">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-[var(--color-surface-sunken)] border-b border-[var(--color-line)] text-[11px] font-semibold text-[var(--color-ink-muted)]">
                                  <th className="py-2 px-3">
                                    Discriminator Key ({yrObj.determinant_column})
                                  </th>
                                  <th className="py-2 px-2.5 text-center">Role</th>
                                  <th className="py-2 px-3">Treaty Code Selection</th>
                                  <th className="py-2 px-2.5 text-center">Status</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[var(--color-line)]">
                                {detItems.map((dItem) => {
                                  const dKey = `${yr}::${dItem.determinant_value}`;
                                  const dSel = determinantSelections[dKey] || {};
                                  const role =
                                    dSel.treaty_type_role ||
                                    dItem.inferred_role ||
                                    'QS';
                                  const selectedCode =
                                    dSel.selected_treaty_code ??
                                    dItem.selected_treaty_code ??
                                    '';
                                  const itemOptions = dItem.options || [];

                                  return (
                                    <tr
                                      key={dItem.determinant_value}
                                      className="hover:bg-[var(--color-surface-sunken)]/50 transition-colors"
                                    >
                                      <td className="py-2 px-3 align-middle">
                                        <div className="font-mono font-semibold text-xs text-[var(--color-ink)]">
                                          {dItem.determinant_value}
                                        </div>
                                        <div className="text-[10px] font-medium text-[var(--color-ink-muted)]">
                                          {Number(dItem.row_count || 0).toLocaleString('en-US')}{' '}
                                          rows
                                        </div>
                                      </td>

                                      <td className="py-2 px-2.5 align-middle text-center">
                                        {role === 'QS' ? (
                                          <Badge tone="klaim">Quota Share (QS)</Badge>
                                        ) : (
                                          <Badge tone="warning">Surplus (SPL)</Badge>
                                        )}
                                      </td>

                                      <td className="py-2 px-3 align-middle min-w-[250px]">
                                        <select
                                          value={selectedCode}
                                          onChange={(e) =>
                                            handleDeterminantTreatyChange(
                                              yr,
                                              dItem.determinant_value,
                                              role,
                                              e.target.value,
                                              itemOptions
                                            )
                                          }
                                          disabled={
                                            isLocked || itemOptions.length === 0
                                          }
                                          className="w-full px-2.5 py-1.5 text-xs font-medium rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-brand)] disabled:opacity-60"
                                        >
                                          <option value="">
                                            -- Select Treaty Code --
                                          </option>
                                          {itemOptions.map((opt) => (
                                            <option
                                              key={opt.treaty_code}
                                              value={opt.treaty_code}
                                            >
                                              {opt.treaty_code} — {opt.treaty_name}
                                              {formatOptionBrokerTag(opt)}
                                            </option>
                                          ))}
                                        </select>
                                        {(() => {
                                          const activeOpt = itemOptions.find(
                                            (o) => o.treaty_code === selectedCode
                                          );
                                          const brokerText =
                                            activeOpt?.broker_label ||
                                            dItem.broker_label;
                                          if (!brokerText) return null;
                                          return (
                                            <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[var(--color-ink-muted)] font-medium">
                                              <Building2 className="w-3 h-3 text-[var(--color-brand)] shrink-0" />
                                              <span className="truncate">
                                                Channel: <strong className="text-[var(--color-ink)]">{brokerText}</strong>
                                              </span>
                                            </div>
                                          );
                                        })()}
                                      </td>

                                      <td className="py-2 px-2.5 align-middle text-center">
                                        <Badge tone="valid" dot>
                                          Active
                                        </Badge>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-semibold text-[var(--color-ink-muted)] mb-1">
                                Quota Share Treaty (QS)
                              </label>
                              <select
                                value={currentSel.treaty_code_qs}
                                onChange={(e) =>
                                  handleTreatyChange(
                                    yr,
                                    'QS',
                                    e.target.value,
                                    qsOptions
                                  )
                                }
                                disabled={isLocked || qsOptions.length === 0}
                                className="w-full px-2.5 py-1.5 text-xs font-medium rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-brand)] disabled:opacity-60"
                              >
                                <option value="">
                                  {qsOptions.length === 0
                                    ? '-- No QS Treaty in Year --'
                                    : '-- None (No QS) --'}
                                </option>
                                {qsOptions.map((opt) => (
                                  <option
                                    key={opt.treaty_code}
                                    value={opt.treaty_code}
                                  >
                                    {opt.treaty_code} — {opt.treaty_name}
                                    {formatOptionBrokerTag(opt)}
                                  </option>
                                ))}
                              </select>
                              {(() => {
                                const activeQsOpt = qsOptions.find(
                                  (o) => o.treaty_code === currentSel.treaty_code_qs
                                );
                                if (!activeQsOpt?.broker_label) return null;
                                return (
                                  <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[var(--color-ink-muted)] font-medium">
                                    <Building2 className="w-3 h-3 text-[var(--color-brand)] shrink-0" />
                                    <span className="truncate">
                                      Channel: <strong className="text-[var(--color-ink)]">{activeQsOpt.broker_label}</strong>
                                    </span>
                                  </div>
                                );
                              })()}
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-[var(--color-ink-muted)] mb-1">
                                Surplus Treaty (SPL)
                              </label>
                              <select
                                value={currentSel.treaty_code_surplus}
                                onChange={(e) =>
                                  handleTreatyChange(
                                    yr,
                                    'SPL',
                                    e.target.value,
                                    splOptions
                                  )
                                }
                                disabled={isLocked || splOptions.length === 0}
                                className="w-full px-2.5 py-1.5 text-xs font-medium rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-brand)] disabled:opacity-60"
                              >
                                <option value="">
                                  {splOptions.length === 0
                                    ? '-- No Surplus Treaty in Year --'
                                    : '-- None (No Surplus) --'}
                                </option>
                                {splOptions.map((opt) => (
                                  <option
                                    key={opt.treaty_code}
                                    value={opt.treaty_code}
                                  >
                                    {opt.treaty_code} — {opt.treaty_name}
                                    {formatOptionBrokerTag(opt)}
                                  </option>
                                ))}
                              </select>
                              {(() => {
                                const activeSplOpt = splOptions.find(
                                  (o) => o.treaty_code === currentSel.treaty_code_surplus
                                );
                                if (!activeSplOpt?.broker_label) return null;
                                return (
                                  <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[var(--color-ink-muted)] font-medium">
                                    <Building2 className="w-3 h-3 text-[var(--color-brand)] shrink-0" />
                                    <span className="truncate">
                                      Channel: <strong className="text-[var(--color-ink)]">{activeSplOpt.broker_label}</strong>
                                    </span>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {isValidationRunning && !error && (
            <div className="p-4 rounded-[var(--radius-card)] bg-[var(--color-info-soft)] border border-[var(--color-info)]/30 text-[var(--color-ink)] space-y-1 animate-in fade-in">
              <div className="flex items-center gap-2 font-semibold text-sm text-[var(--color-info)]">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Validation Running in Background</span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                Another validation job is currently active. Monitor live progress in the status widget at the bottom-right corner.
              </p>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-[var(--radius-card)] bg-[var(--color-danger-soft)] border border-[var(--color-danger)]/30 text-[var(--color-danger)] space-y-1 animate-in fade-in">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Validation Notice</span>
              </div>
              <p className="text-xs leading-relaxed font-medium">
                {error}
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 px-6 py-3.5 border-t border-[var(--color-line)] bg-[var(--color-surface-sunken)]/80 shrink-0">
          <div className="text-[11px] font-medium text-[var(--color-ink-muted)] hidden sm:block">
            Clicking <strong>Run Validation</strong> automatically saves treaty selections before starting.
          </div>
          <div className="flex items-center gap-2.5 ml-auto">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleExecute}
              disabled={isLocked || treatyLoading}
              loading={loading || isValidationRunning}
              icon={Play}
            >
              {loading
                ? 'Saving & Starting...'
                : isValidationRunning
                ? 'Validation Running...'
                : 'Run Validation'}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
