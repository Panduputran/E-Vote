import { useState, useEffect, useMemo, useCallback } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { PageHeader, Button, IconButton, DropdownSelect } from '../components/ui';
import { SegmentedControl } from '../components/dashboard';
import CedantSearchSelect from '../components/ui/CedantSearchSelect';
import ValidationSoaSummaryTab from '../components/validation/ValidationSoaSummaryTab';
import ValidationSoaSummaryV2Tab from '../components/validation/ValidationSoaSummaryV2Tab';
import { FALLBACK_COMPANY_NAMES } from '../components/validation/validationConstants';
import {
  getValidationFilters,
  peekValidationFilters,
  clearValidationCache,
  getCedantCompCodes,
} from '../api/borderoApi';

export default function ExecutiveOverviewPage({ variant = 'summary-2' }) {
  const isSummary1 = variant === 'summary-1';
  const [selectedCategory, setSelectedCategory] = useState('PREMI');
  const selectedCob = 'FIRE';
  const [selectedCedant, setSelectedCedant] = useState('ALL');
  const [selectedPeriod, setSelectedPeriod] = useState('ALL');
  const initialMeta = useMemo(() => peekValidationFilters('FIRE', 'PREMI'), []);
  const [cedantOptions, setCedantOptions] = useState(() => {
    if (initialMeta?.status === 'success' && Array.isArray(initialMeta.cedants)) {
      return initialMeta.cedants.map((c) => {
        const code = String(c.code || '').trim();
        const codeUpper = code.toUpperCase();
        const compName = FALLBACK_COMPANY_NAMES[codeUpper] || String(c.name || code).trim();
        return {
          ...c,
          code,
          comp_code: c.comp_code || code,
          name: compName,
          label: compName && compName !== code ? `${code} - ${compName}` : code,
        };
      });
    }
    return [];
  });
  const [periodOptions, setPeriodOptions] = useState(() =>
    initialMeta?.status === 'success' && Array.isArray(initialMeta.periods) ? initialMeta.periods : []
  );
  const [cedantPeriods, setCedantPeriods] = useState(() =>
    initialMeta?.status === 'success' && initialMeta.cedant_periods ? initialMeta.cedant_periods : {}
  );
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [loadingMeta, setLoadingMeta] = useState(false);

  const loadMetadata = useCallback(async (force = false) => {
    const cached = !force ? peekValidationFilters(selectedCob, selectedCategory) : null;
    if (!cached) {
      setLoadingMeta(true);
    }
    try {
      const [filterRes, compRes] = await Promise.allSettled([
        getValidationFilters(selectedCob, selectedCategory, force),
        getCedantCompCodes(),
      ]);

      const mergedCompMap = { ...FALLBACK_COMPANY_NAMES };
      if (compRes.status === 'fulfilled' && Array.isArray(compRes.value?.data)) {
        compRes.value.data.forEach((item) => {
          const code = String(item.comp_code || '').trim().toUpperCase();
          const name = String(item.comp_name || '').trim();
          if (code && name) {
            mergedCompMap[code] = name;
          }
        });
      }

      if (filterRes.status === 'fulfilled' && filterRes.value?.status === 'success') {
        const f = filterRes.value;
        const enrichedCedants = (f.cedants || []).map((c) => {
          const code = String(c.code || '').trim();
          const codeUpper = code.toUpperCase();
          const compName = mergedCompMap[codeUpper] || String(c.name || code).trim();
          return {
            ...c,
            code,
            comp_code: c.comp_code || code,
            name: compName,
            label: compName && compName !== code ? `${code} - ${compName}` : code,
          };
        });
        setCedantOptions(enrichedCedants);
        setPeriodOptions(f.periods || []);
        setCedantPeriods(f.cedant_periods || {});
      }
    } catch {
      // Fallback gracefully using empty options
    } finally {
      setLoadingMeta(false);
    }
  }, [selectedCob, selectedCategory]);

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore) {
        loadMetadata();
      }
    });
    return () => {
      ignore = true;
    };
  }, [loadMetadata]);

  const availablePeriods = useMemo(() => {
    if (selectedCedant !== 'ALL' && cedantPeriods?.[selectedCedant]?.length > 0) {
      return cedantPeriods[selectedCedant];
    }
    return periodOptions;
  }, [selectedCedant, cedantPeriods, periodOptions]);

  const handleCategoryChange = (nextCat) => {
    if (nextCat === selectedCategory) return;
    setSelectedCategory(nextCat);
    setSelectedPeriod('ALL');
  };

  const handleCedantChange = (nextCedant) => {
    setSelectedCedant(nextCedant);
    setSelectedPeriod('ALL');
  };

  const handleResetFilters = () => {
    setSelectedCedant('ALL');
    setSelectedPeriod('ALL');
  };

  const isFiltered = selectedCedant !== 'ALL' || selectedPeriod !== 'ALL';

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 py-6 space-y-5 saas-page-enter">
      <PageHeader
        eyebrow="Executive Overview"
        title={isSummary1 ? 'Summary 1 — SOA Reconciliation' : 'Summary 2 — Executive Summary'}
        description={
          isSummary1
            ? 'Ringkasan rekonsiliasi SOA per cedant, treaty, dan mata uang (Summary V1)'
            : 'Ringkasan eksekutif portofolio bordereau tervalidasi (Premium & Claims)'
        }
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <IconButton
              variant="secondary"
              size="toolbar"
              icon={RefreshCw}
              spinIcon={loadingMeta}
              onClick={() => {
                clearValidationCache();
                loadMetadata(true);
                setRefreshTrigger((c) => c + 1);
              }}
              label={isSummary1 ? 'Refresh Summary 1' : 'Refresh Summary 2'}
            />
          </div>
        }
      />

      {/* Global Filter Bar (Category + COB, Ceding Company, Period) */}
      <div className="bg-[var(--color-surface)] p-4 rounded-[var(--radius-surface)] border border-[var(--color-line)] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Left Group: Bordero Category Switcher + COB */}
        <div className="flex items-center gap-3 flex-wrap">
          <SegmentedControl
            size="sm"
            variant="surface"
            value={selectedCategory}
            onChange={handleCategoryChange}
            options={[
              { value: 'PREMI', label: 'Premium' },
              { value: 'KLAIM', label: 'Claims' },
            ]}
          />

          <div className="px-3 py-1.5 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-xs font-bold text-[var(--color-ink)] font-mono">
            {selectedCob}
          </div>
        </div>

        {/* Right Group: Global Cedant + Period + Reset */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <CedantSearchSelect
            value={selectedCedant}
            onChange={handleCedantChange}
            options={cedantOptions}
            allLabel="All Cedants"
            className="w-full sm:w-64"
          />

          <DropdownSelect
            value={selectedPeriod}
            onChange={setSelectedPeriod}
            options={[
              { value: 'ALL', label: 'All Periods' },
              ...(selectedPeriod !== 'ALL' && !availablePeriods.includes(selectedPeriod)
                ? [{ value: selectedPeriod, label: selectedPeriod }]
                : []),
              ...availablePeriods.map((p) => ({ value: p, label: p })),
            ]}
            className="w-40 sm:w-44"
          />

          {isFiltered && (
            <IconButton
              icon={X}
              onClick={handleResetFilters}
              label="Reset All Filters"
              className="text-[var(--color-ink-muted)] hover:text-[var(--color-danger)]"
            />
          )}
        </div>
      </div>

      {/* Overview Summary Body */}
      {isSummary1 ? (
        <ValidationSoaSummaryTab
          key={`overview-v1-${selectedCategory}`}
          category={selectedCategory}
          cob={selectedCob}
          selectedCedant={selectedCedant}
          selectedPeriod={selectedPeriod}
          onSelectCedant={handleCedantChange}
          onSelectPeriod={setSelectedPeriod}
          refreshTrigger={refreshTrigger}
        />
      ) : (
        <ValidationSoaSummaryV2Tab
          key={`overview-v2-${selectedCategory}`}
          category={selectedCategory}
          cob={selectedCob}
          selectedCedant={selectedCedant}
          selectedPeriod={selectedPeriod}
          onSelectCedant={handleCedantChange}
          onSelectPeriod={setSelectedPeriod}
          refreshTrigger={refreshTrigger}
        />
      )}
    </div>
  );
}
