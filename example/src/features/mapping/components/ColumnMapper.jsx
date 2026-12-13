import { memo, useMemo, useEffect, useState, useCallback, useRef } from 'react';
import {
  RefreshCcw,
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  ToggleLeft,
  ToggleRight,
  BookmarkCheck,
  CopyCheck,
  Sparkles,
  Layers,
  Loader2,
  Check,
  Download,
  FileSpreadsheet,
  Trash2,
  X,
  Search,
  CheckCheck,
  MinusCircle,
  Table2,
  AlertTriangle,
} from 'lucide-react';
import { getIprSchema, normalizeIprMapping } from '../../../data/iprMasterData';
import { applyKnowledgeBaseMatch, autoMatchColumns, detectDualCededPremiumColumns, getFireClaimReferenceVariant, getPremiumReferenceVariant, isCanonicalIprSource, sanitizeDbFieldName, suggestSqlType } from '../utils/matcher';
import { getMappingPresets, saveMappingPreset, deleteMappingPreset, getMappingKnowledge, reinspectSheet } from '../../../api/borderoApi';
import { Button, Modal, FileIdBadge, DropdownSelect } from '../../../components/ui';
import { useCedants } from '../../../hooks/useCedants';
import { useSettings } from '../../../context/SettingsContext';
import {
  buildCsvContent,
  escapeHtml,
  triggerBlobDownload,
} from '../../../utils/downloadUtils';

const isUntitledColumn = (name) => /^unnamed_\d+$/i.test(String(name));
const excelColumnLetter = (index) => {
  let number = index + 1;
  let letter = '';
  while (number > 0) {
    number -= 1;
    letter = String.fromCharCode(65 + (number % 26)) + letter;
    number = Math.floor(number / 26);
  }
  return letter;
};
const sourceColumnLabel = (name) => isUntitledColumn(name)
  ? `Column ${excelColumnLetter(Number(name.split('_')[1]))} (untitled)`
  : name;


const SQL_TYPE_OPTIONS = [
  { value: 'TEXT', label: 'TEXT', color: '#10B981' },
  { value: 'NUMERIC(28, 6)', label: 'NUMERIC(28, 6)', color: '#3B82F6' },
  { value: 'BIGINT', label: 'BIGINT', color: '#8B5CF6' },
  { value: 'INTEGER', label: 'INTEGER', color: '#EC4899' },
  { value: 'TIMESTAMP', label: 'TIMESTAMP', color: '#F59E0B' },
  { value: 'DATE', label: 'DATE', color: '#F97316' },
  { value: 'BOOLEAN', label: 'BOOLEAN', color: '#14B8A6' },
];

const SourceSelect = memo(function SourceSelect({
  field,
  value,
  options = [],
  status = 'default',
  onSelect,
}) {
  return (
    <DropdownSelect
      value={value}
      onChange={(val) => onSelect(field, val)}
      options={options}
      placeholder="-- Select Excel Column --"
      searchable={true}
      searchPlaceholder="Search column..."
      status={status}
      clearable={Boolean(value)}
      className="w-full h-8.5 text-xs font-semibold"
    />
  );
});

export default function ColumnMapper({
  fileItem = {},
  cob = 'FIRE',
  category = 'PREMIUM',
  cedantName = '',
  sourceColumns = [],
  mapping = {},
  nonIprConfig = {},
  onMappingChange,
  onNonIprConfigChange,
  onSheetReinspected,
  onApplyToAllFiles,
  onApplyNonIprToAllFiles,
}) {
  const { enableAdaptiveKnowledge } = useSettings();
  const [filterText, setFilterText] = useState('');
  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'REQUIRED' | 'UNMAPPED' | 'MAPPED'
  const [headerModalOpen, setHeaderModalOpen] = useState(false);
  const [draftHeaderRow, setDraftHeaderRow] = useState(0);
  const [draftHeaderDepth, setDraftHeaderDepth] = useState(1);
  const [isReinspecting, setIsReinspecting] = useState(false);
  const activeCob = cob || fileItem?.cob || 'FIRE';
  const activeCategory = category || fileItem?.category || 'PREMIUM';
  const activeCedant = cedantName || fileItem?.cedant || 'CEDANT';

  const { compCodeMap, cedants } = useCedants();

  const matchedCedant = useMemo(() => {
    if (!activeCedant) return null;
    const lower = String(activeCedant).toLowerCase();
    return cedants.find(c => 
      c.code.toLowerCase() === lower || 
      c.name.toLowerCase() === lower ||
      c.shortName?.toLowerCase() === lower
    ) || null;
  }, [cedants, activeCedant]);

  const resolvedCompCode = useMemo(() => {
    if (matchedCedant) {
      return compCodeMap[matchedCedant.code] || matchedCedant.comp_code || '';
    }
    const directCode = compCodeMap[String(activeCedant).toLowerCase()];
    if (directCode) return directCode;
    return '';
  }, [matchedCedant, compCodeMap, activeCedant]);

  const resolvedCedantName = matchedCedant?.name || activeCedant;
  const resolvedCedantCode = matchedCedant?.code || activeCedant;

  const [availablePresets, setAvailablePresets] = useState([]);
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [presetFeedback, setPresetFeedback] = useState(null);
  const [saveStatus, setSaveStatus] = useState(null);
  const [isDeletingPreset, setIsDeletingPreset] = useState(false);
  const [deletePresetModal, setDeletePresetModal] = useState({ isOpen: false, preset: null });

  // State Adaptive Knowledge
  const [knowledgeData, setKnowledgeData] = useState(null);
  const [adaptiveStatus, setAdaptiveStatus] = useState('loading'); // 'loading' | 'processing' | 'done' | 'error'
  const [adaptiveMatchCount, setAdaptiveMatchCount] = useState(0);
  const [appliedKnowledgeKey, setAppliedKnowledgeKey] = useState('');
  const latestMappingRef = useRef(mapping);

  useEffect(() => {
    latestMappingRef.current = mapping;
  }, [mapping]);

  // State Modal Ekspor Berformat Rapi (Excel & CSV)
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportSourceType, setExportSourceType] = useState('ACTIVE');
  const [exportFileFormat, setExportFileFormat] = useState('XLS');
  const [exportSortOrder, setExportSortOrder] = useState('MASTER');

  const presetKey = `preset_mapping_${String(resolvedCedantCode).toLowerCase()}_${String(activeCob).toLowerCase()}_${String(activeCategory).toLowerCase()}`;

  const targetSchema = useMemo(() => {
    return getIprSchema(activeCob, activeCategory);
  }, [activeCob, activeCategory]);
  const isUnverifiedSchema = targetSchema.length > 0 && targetSchema.every((col) => col.verified === false);

  // Perhitungan status kelengkapan kolom wajib
  const totalRequired = useMemo(() => targetSchema.filter((col) => col.required).length, [targetSchema]);
  const mappedRequired = useMemo(() => targetSchema.filter((col) => col.required && mapping?.[col.dbField]).length, [targetSchema, mapping]);
  const isComplete = totalRequired > 0 && mappedRequired === totalRequired;

  // AUTO-DETECTOR CERDAS: Membaca Period + Sheet/Broker + Versi File (v...)
  const resolvedPeriodValue = useMemo(() => {
    const rawPeriod = String(fileItem?.period || 'Q1').trim();
    const rawYear = String(fileItem?.receivedDate || new Date().getFullYear()).trim();
    const fileName = String(fileItem?.name || '').trim();

    // 1. Format Period Dasar (contoh: "Q1 2026")
    let basePeriod = /\b20\d{2}\b/.test(rawPeriod) ? rawPeriod : `${rawPeriod} ${rawYear}`;
    basePeriod = basePeriod.toUpperCase().trim();

    // 2. Deteksi Versi File (contoh: "v3749650", "v33032032", "v2")
    const versionMatch = fileName.match(/_(v\d+)/i) || fileName.match(/[-_\s]?(v\d+[\w.]*)/i);
    const versionSuffix = versionMatch ? versionMatch[1].toLowerCase() : '';

    // 3. Rakit Teks Dinamis dengan Tanda Strip (-) yang Konsisten
    if (versionSuffix) {
      return `${basePeriod} - ${versionSuffix}`;
    }

    return basePeriod;
  }, [fileItem?.period, fileItem?.receivedDate, fileItem?.name]);

  const mappedCount = useMemo(() => {
    return targetSchema.filter((col) => {
      const isPeriodCol = col.dbField === 'period';
      return Boolean(mapping?.[col.dbField] || (isPeriodCol ? (mapping?.period || resolvedPeriodValue) : ''));
    }).length;
  }, [targetSchema, mapping, resolvedPeriodValue]);

  const safeSourceColumns = useMemo(() => {
    if (Array.isArray(sourceColumns) && sourceColumns.length > 0) {
      return sourceColumns;
    }
    const currentSheet = fileItem?.selectedSheet;
    return fileItem?.available_sheets_columns?.[currentSheet] || [];
  }, [sourceColumns, fileItem]);

  const activeSheetLayout = useMemo(() => {
    const currentSheet = fileItem?.selectedSheet;
    return fileItem?.inspectData?.sheet_layouts?.[currentSheet] || null;
  }, [fileItem]);

  const activeRawRows = useMemo(() => {
    const currentSheet = fileItem?.selectedSheet;
    return fileItem?.inspectData?.sheet_raw_rows?.[currentSheet] || [];
  }, [fileItem]);

  const activeColumnDetailsMap = useMemo(() => {
    const currentSheet = fileItem?.selectedSheet;
    const details = fileItem?.inspectData?.sheet_column_details?.[currentSheet] || [];
    const map = new Map();
    details.forEach((d) => {
      if (d?.name) map.set(d.name, d);
    });
    return map;
  }, [fileItem]);

  const hasTypeSanityWarning = useCallback((sqlType, detail) => {
    if (!detail || !detail.samples || detail.samples.length === 0) return null;
    const kind = detail.inferred_kind;
    const normType = String(sqlType || '').toUpperCase();
    if ((normType === 'TIMESTAMP' || normType === 'DATE') && kind === 'text') {
      return 'Sampel terlihat seperti teks biasa, bukan tanggal';
    }
    if ((normType.startsWith('NUMERIC') || normType === 'BIGINT' || normType === 'INTEGER') && kind === 'text') {
      return 'Sampel terlihat seperti teks, bukan angka';
    }
    return null;
  }, []);

  const handleOpenHeaderModal = () => {
    setDraftHeaderRow(activeSheetLayout?.header_row ?? 0);
    setDraftHeaderDepth(activeSheetLayout?.depth ?? 1);
    setHeaderModalOpen(true);
  };

  const handleApplyHeaderOverride = async () => {
    if (!fileItem?.file_id || !fileItem?.selectedSheet) return;
    try {
      setIsReinspecting(true);
      const res = await reinspectSheet({
        file_id: fileItem.file_id,
        sheet_name: fileItem.selectedSheet,
        header_row: Number(draftHeaderRow),
        header_depth: Number(draftHeaderDepth),
      });
      if (res?.status === 'success' && res?.data) {
        onSheetReinspected?.(res.data);
        setHeaderModalOpen(false);
        setPresetFeedback({
          type: 'success',
          message: `Struktur header diperbarui ke Baris #${Number(draftHeaderRow) + 1} (${draftHeaderDepth === 2 ? '2 baris bertingkat' : '1 baris tunggal'}) — ${res.data.columns?.length || 0} kolom terdeteksi.`,
        });
        setTimeout(() => setPresetFeedback(null), 4500);
      }
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Gagal memperbarui baris header.';
      setPresetFeedback({ type: 'error', message: msg });
      setTimeout(() => setPresetFeedback(null), 4500);
    } finally {
      setIsReinspecting(false);
    }
  };

  const isCanonicalSource = useMemo(() => {
    return isCanonicalIprSource(safeSourceColumns, targetSchema);
  }, [safeSourceColumns, targetSchema]);

  const dualPremiInfo = useMemo(() => {
    return detectDualCededPremiumColumns(safeSourceColumns);
  }, [safeSourceColumns]);

  const sourceDropdownOptions = useMemo(() => {
    const list = [
      {
        value: '',
        label: '-- Select Excel Column --',
        color: '#9CA3AF',
        icon: MinusCircle,
      },
    ];
    const usedSourceSet = new Set(Object.values(mapping || {}));

    safeSourceColumns.forEach((col) => {
      const isUntitled = isUntitledColumn(col);
      const isUsed = usedSourceSet.has(col);
      const detail = activeColumnDetailsMap.get(col);
      const colPrefix = detail?.excel_col ? `[${detail.excel_col}] ` : '';
      list.push({
        value: col,
        label: `${colPrefix}${sourceColumnLabel(col)}`,
        badge: isUntitled ? 'Untitled' : (isUsed ? 'Mapped' : undefined),
        color: isUsed ? 'var(--color-valid)' : '#3B82F6',
        icon: isUsed ? CheckCircle2 : undefined,
      });
    });
    return list;
  }, [safeSourceColumns, mapping, activeColumnDetailsMap]);

  const presetDropdownOptions = useMemo(() => {
    return availablePresets.map((p) => ({
      value: String(p.id),
      label: p.preset_name,
      badge: new Date(p.created_at).toLocaleDateString('en-US'),
      color: 'var(--color-valid)',
      icon: BookmarkCheck,
    }));
  }, [availablePresets]);

  // Load daftar preset dari database PostgreSQL
  const loadPresetsList = useCallback(async () => {
    try {
      const res = await getMappingPresets({
        cedant: String(resolvedCedantCode).toLowerCase(),
        cob: String(activeCob).toUpperCase(),
        category: String(activeCategory).toLowerCase(),
      });
      if (res && res.data) {
        const userPresets = res.data.filter(
          (p) => !String(p?.preset_name || '').startsWith('[AUTO-LEARNED]')
        );
        setAvailablePresets(userPresets);
        if (userPresets.length > 0 && !selectedPresetId) {
          setSelectedPresetId(String(userPresets[0].id));
        }
      }
    } catch {
      // Gagal memuat daftar preset
    }
  }, [resolvedCedantCode, activeCob, activeCategory, selectedPresetId]);

  useEffect(() => {
    let isMounted = true;
    const reqParams = {
      cedant: String(resolvedCedantCode).toLowerCase(),
      cob: String(activeCob).toUpperCase(),
      category: String(activeCategory).toLowerCase(),
    };

    queueMicrotask(() => {
      if (!isMounted) return;
      setAdaptiveStatus('loading');
      setKnowledgeData(null);
      setAdaptiveMatchCount(0);
    });

    getMappingPresets(reqParams).then((res) => {
      if (isMounted && res?.data) {
        const userPresets = res.data.filter(
          (p) => !String(p?.preset_name || '').startsWith('[AUTO-LEARNED]')
        );
        setAvailablePresets(userPresets);
        if (userPresets.length > 0) {
          setSelectedPresetId((prev) => prev || String(userPresets[0].id));
        }
      }
    }).catch(() => { });

    getMappingKnowledge(reqParams).then((res) => {
      if (!isMounted) return;
      if (res?.data) {
        setKnowledgeData(res.data);
      } else {
        setAdaptiveStatus('error');
      }
    }).catch(() => {
      if (isMounted) setAdaptiveStatus('error');
    });

    return () => {
      isMounted = false;
    };
  }, [resolvedCedantCode, activeCob, activeCategory]);

  // Eksekusi auto-match jika belum terpetakan
  useEffect(() => {
    if (safeSourceColumns.length === 0 || Object.keys(mapping || {}).length > 0) return;

    // PRIORITAS 1: Jika berkas adalah format IPR terstandardisasi / hasil download dari web
    const isStandardized = isCanonicalIprSource(safeSourceColumns, targetSchema);
    if (isStandardized) {
      const resolvedSchemaKey = `${String(activeCob).toUpperCase().includes('CREDIT') || String(activeCob).toUpperCase().includes('KREDIT') ? 'CREDIT' : 'FIRE'}_${/claim|klaim/i.test(activeCategory) ? 'CLAIM' : 'PREMIUM'}`;
      const rawMatch = autoMatchColumns(safeSourceColumns, targetSchema, activeCedant, fileItem?.selectedSheet, resolvedSchemaKey);
      const autoMapping = (rawMatch && rawMatch.mapping) ? { ...rawMatch.mapping } : { ...(rawMatch || {}) };
      autoMapping.period = autoMapping.period || resolvedPeriodValue;

      if (onMappingChange) onMappingChange(autoMapping);
      queueMicrotask(() => {
        setPresetFeedback({
          type: 'success',
          message: 'Format IPR Terstandardisasi Terdeteksi — Seluruh kolom terpetakan otomatis secara langsung.',
        });
      });
      setTimeout(() => setPresetFeedback(null), 4000);
      return;
    }

    // PRIORITAS 2: Cek saved mapping preset dari localStorage
    let savedMapping = null;
    try {
      const cached = localStorage.getItem(presetKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        savedMapping = normalizeIprMapping(parsed.mapping);
      }
    } catch {
      // Abaikan error cache
    }

    if (savedMapping) {
      const validSaved = {};
      Object.keys(savedMapping).forEach((key) => {
        if (key === 'ceded_premium_100' && dualPremiInfo.hasDualColumns) return;
        if (key === 'period' || safeSourceColumns.includes(savedMapping[key])) {
          validSaved[key] = savedMapping[key];
        }
      });
      if (Object.keys(validSaved).length > 0) {
        if (onMappingChange) onMappingChange(validSaved);
        return;
      }
    }

    // PRIORITAS 3: Cek preset database yang tersedia jika ada
    if (availablePresets.length > 0) {
      try {
        const firstPreset = availablePresets[0];
        const parsed = JSON.parse(firstPreset.mapping_json);
        const presetMapping = normalizeIprMapping(parsed.mapping || parsed);
        const validPreset = {};
        Object.keys(presetMapping).forEach((key) => {
          if (key === 'period') return;
          if (key === 'ceded_premium_100' && dualPremiInfo.hasDualColumns) return;
          if (safeSourceColumns.includes(presetMapping[key])) {
            validPreset[key] = presetMapping[key];
          }
        });
        if (Object.keys(validPreset).length >= 3) {
          validPreset.period = resolvedPeriodValue;
          if (onMappingChange) onMappingChange(validPreset);
          queueMicrotask(() => {
            setPresetFeedback({
              type: 'info',
              message: `Preset "${firstPreset.preset_name}" otomatis diterapkan dari database.`,
            });
          });
          setTimeout(() => setPresetFeedback(null), 3500);
          return;
        }
      } catch {
        // Abaikan jika parsing preset database gagal
      }
    }

    // PRIORITAS 4: Eksekusi auto-match umum (variant mentah & bipartite fuzzy matching)
    const resolvedSchemaKey = `${String(activeCob).toUpperCase().includes('CREDIT') || String(activeCob).toUpperCase().includes('KREDIT') ? 'CREDIT' : 'FIRE'}_${/claim|klaim/i.test(activeCategory) ? 'CLAIM' : 'PREMIUM'}`;
    const rawMatch = autoMatchColumns(safeSourceColumns, targetSchema, activeCedant, fileItem?.selectedSheet, resolvedSchemaKey);
    const autoMapping = (rawMatch && rawMatch.mapping) ? { ...rawMatch.mapping } : { ...(rawMatch || {}) };

    // Auto-fill period terdeteksi
    autoMapping.period = autoMapping.period || resolvedPeriodValue;

    if (onMappingChange) onMappingChange(autoMapping);
  }, [safeSourceColumns, targetSchema, mapping, onMappingChange, presetKey, resolvedPeriodValue, activeCedant, fileItem?.selectedSheet, availablePresets, dualPremiInfo.hasDualColumns]);

  // Auto-enable premi_qs & premi_spl di Non-IPR ketika file sumber memiliki kedua kolom tersebut
  useEffect(() => {
    if (!dualPremiInfo.hasDualColumns || !onNonIprConfigChange) return;
    const { qsSourceCol, splSourceCol } = dualPremiInfo;
    if (!qsSourceCol || !splSourceCol) return;

    const mappedSources = new Set(Object.values(mapping || {}));
    const needsQsInit = !mappedSources.has(qsSourceCol) && nonIprConfig?.[qsSourceCol] === undefined;
    const needsSplInit = !mappedSources.has(splSourceCol) && nonIprConfig?.[splSourceCol] === undefined;

    if (needsQsInit || needsSplInit) {
      onNonIprConfigChange((prev) => {
        const next = { ...(prev || {}) };
        if (needsQsInit && next[qsSourceCol] === undefined) {
          next[qsSourceCol] = {
            enabled: true,
            dbField: 'premi_qs',
            sqlType: 'NUMERIC(28, 6)',
          };
        }
        if (needsSplInit && next[splSourceCol] === undefined) {
          next[splSourceCol] = {
            enabled: true,
            dbField: 'premi_spl',
            sqlType: 'NUMERIC(28, 6)',
          };
        }
        return next;
      });
    }
  }, [dualPremiInfo, mapping, nonIprConfig, onNonIprConfigChange]);

  // Pemrosesan & Pencocokan Adaptive Knowledge (dikontrol oleh Settings ON/OFF)
  useEffect(() => {
    if (!enableAdaptiveKnowledge) {
      queueMicrotask(() => {
        setAdaptiveStatus('disabled');
        setAdaptiveMatchCount(0);
      });
      return;
    }
    if (!knowledgeData || safeSourceColumns.length === 0) return;

    const currentSignature = `${fileItem?.file_id || fileItem?.name || 'file'}_${fileItem?.selectedSheet || 'sheet'}_${String(resolvedCedantCode).toLowerCase()}_${String(activeCob).toUpperCase()}_${String(activeCategory).toLowerCase()}`;
    if (appliedKnowledgeKey === currentSignature) return;

    if (isCanonicalSource) {
      queueMicrotask(() => {
        setAppliedKnowledgeKey(currentSignature);
        setAdaptiveStatus('done');
      });
      return;
    }

    let isCancelled = false;
    queueMicrotask(() => {
      if (!isCancelled) setAdaptiveStatus('processing');
    });

    const processTimer = setTimeout(() => {
      if (isCancelled) return;
      const currentMap = latestMappingRef.current || {};
      const kbResult = applyKnowledgeBaseMatch(
        safeSourceColumns,
        targetSchema,
        knowledgeData,
        currentMap
      );
      setAdaptiveMatchCount(kbResult.learnedCount || 0);
      setAppliedKnowledgeKey(currentSignature);
      setAdaptiveStatus('done');

      if (kbResult.learnedCount > 0) {
        const enrichedMapping = {
          ...kbResult.mapping,
          period: kbResult.mapping.period || currentMap?.period || resolvedPeriodValue,
        };
        onMappingChange?.(enrichedMapping);

        // Terapkan konfigurasi Non-IPR historis jika tersedia dan belum dikonfigurasi
        const historicalNonIpr = knowledgeData.learned_non_ipr || {};
        if (Object.keys(historicalNonIpr).length > 0 && onNonIprConfigChange) {
          const mappedSources = new Set(Object.values(enrichedMapping));
          onNonIprConfigChange((prevConfig) => {
            const nextConfig = { ...(prevConfig || {}) };
            safeSourceColumns.forEach((srcCol) => {
              if (!mappedSources.has(srcCol) && historicalNonIpr[srcCol] && !nextConfig[srcCol]) {
                nextConfig[srcCol] = {
                  enabled: Boolean(historicalNonIpr[srcCol].enabled),
                  dbField: sanitizeDbFieldName(historicalNonIpr[srcCol].dbField || srcCol),
                  sqlType: historicalNonIpr[srcCol].sqlType || suggestSqlType(srcCol),
                };
              }
            });
            return nextConfig;
          });
        }

        setPresetFeedback({
          type: 'info',
          message: `Adaptive Knowledge: ${kbResult.learnedCount} kolom otomatis dipetakan dari riwayat mapping cedant ini.`,
        });
        setTimeout(() => setPresetFeedback(null), 4500);
      }
    }, 350);

    return () => {
      isCancelled = true;
      clearTimeout(processTimer);
    };
  }, [knowledgeData, safeSourceColumns, targetSchema, isCanonicalSource, fileItem?.file_id, fileItem?.name, fileItem?.selectedSheet, resolvedCedantCode, activeCob, activeCategory, appliedKnowledgeKey, resolvedPeriodValue, onMappingChange, onNonIprConfigChange, enableAdaptiveKnowledge]);

  // Update otomatis state period jika sheet/file berganti
  useEffect(() => {
    if (!resolvedPeriodValue) return;

    if (mapping?.period === undefined) {
      onMappingChange?.({
        ...mapping,
        period: resolvedPeriodValue,
      });
    }
  }, [resolvedPeriodValue, mapping, onMappingChange]);

  // SINKRONISASI KOLOM NON-IPR:
  // Hanya menonaktifkan kolom tambahan JIKA kolom tersebut terpilih di mapping IPR.
  // Menjaga state `enabled: true` dari Apply to All Files agar tidak ter-reset!
  useEffect(() => {
    if (!nonIprConfig || Object.keys(nonIprConfig).length === 0) return;

    const mappedSourceCols = new Set(Object.values(mapping || {}));
    
    const hasConflict = Object.entries(nonIprConfig).some(
      ([source, cfg]) => mappedSourceCols.has(source) && cfg?.enabled === true
    );

    if (hasConflict) {
      onNonIprConfigChange?.((current) =>
        Object.fromEntries(
          Object.entries(current || {}).map(([source, cfg]) => [
            source,
            mappedSourceCols.has(source) ? { ...cfg, enabled: false } : cfg,
          ])
        )
      );
    }
  }, [mapping, nonIprConfig, onNonIprConfigChange]);

  const handleSelectField = useCallback((targetField, sourceCol) => {
    onMappingChange?.((current) => {
      const updated = { ...current };
      if (!sourceCol && targetField !== 'period') delete updated[targetField];
      else updated[targetField] = sourceCol;
      return updated;
    });
  }, [onMappingChange]);

  const handleUpdateNonIprField = (colName, key, value) => {
    onNonIprConfigChange?.((current) => {
      const currentConfig = current?.[colName] || {
        enabled: key === 'enabled' ? value : false,
        dbField: sanitizeDbFieldName(colName),
        sqlType: suggestSqlType(colName),
      };

      return {
        ...(current || {}),
        [colName]: {
          ...currentConfig,
          [key]: value,
        },
      };
    });
  };

  const handleManualAutoMatch = async () => {
    setAdaptiveStatus('loading');
    let activeKnowledge = knowledgeData;
    try {
      const reqParams = {
        cedant: String(resolvedCedantCode).toLowerCase(),
        cob: String(activeCob).toUpperCase(),
        category: String(activeCategory).toLowerCase(),
      };
      const res = await getMappingKnowledge(reqParams, true);
      if (res?.data) {
        activeKnowledge = res.data;
        setKnowledgeData(res.data);
      }
    } catch {
      // Gunakan cache Adaptive Knowledge yang tersedia jika refresh gagal
    }

    setAdaptiveStatus('processing');
    await new Promise((resolve) => setTimeout(resolve, 350));

    const validManual = {};
    const usedSources = new Set();
    Object.entries(latestMappingRef.current || mapping || {}).forEach(([field, source]) => {
      if (field === 'period') {
        validManual.period = source;
      } else if (targetSchema.some((col) => col.dbField === field) &&
        safeSourceColumns.includes(source)) {
        validManual[field] = source;
        usedSources.add(source);
      }
    });
    const remainingSchema = targetSchema.filter((col) => !validManual[col.dbField]);
    const isFireClaim = String(activeCob).toUpperCase().includes('FIRE') && /claim|klaim/i.test(activeCategory);
    const hasClaimReference = isFireClaim && getFireClaimReferenceVariant(safeSourceColumns, activeCedant, fileItem?.selectedSheet);
    const isFirePremium = String(activeCob).toUpperCase().includes('FIRE') && /premi|premium/i.test(activeCategory);
    const hasPremiumReference = isFirePremium && getPremiumReferenceVariant(safeSourceColumns, activeCedant);
    const remainingSources = hasClaimReference || hasPremiumReference
      ? safeSourceColumns : safeSourceColumns.filter((source) => !usedSources.has(source));
    const schemaKey = isFireClaim ? 'FIRE_CLAIM' : isFirePremium ? 'FIRE_PREMIUM' : '';
    const rawMatch = autoMatchColumns(remainingSources, remainingSchema, activeCedant, fileItem?.selectedSheet, schemaKey);
    const autoMapping = (rawMatch && rawMatch.mapping) ? { ...rawMatch.mapping } : { ...(rawMatch || {}) };
    let merged = { ...autoMapping, ...validManual };

    // Terapkan Adaptive Knowledge pada kolom yang masih belum terpetakan (hanya cedant yang sama & jika aktif di Settings)
    let extraMatched = 0;
    if (enableAdaptiveKnowledge && activeKnowledge && !rawMatch?.isStandardizedIpr) {
      const kbResult = applyKnowledgeBaseMatch(
        safeSourceColumns,
        targetSchema,
        activeKnowledge,
        merged
      );
      merged = { ...kbResult.mapping };
      extraMatched = kbResult.learnedCount || 0;
    }
    setAdaptiveMatchCount(extraMatched);
    setAdaptiveStatus(enableAdaptiveKnowledge ? 'done' : 'disabled');

    if (!merged.period) {
      merged.period = mapping?.period || resolvedPeriodValue;
    }
    if (onMappingChange) onMappingChange(merged);
    if (rawMatch?.isStandardizedIpr) {
      setPresetFeedback({ type: 'success', message: 'Format IPR Terstandardisasi Terdeteksi — Seluruh kolom terpetakan 100% otomatis.' });
    } else {
      setPresetFeedback({
        type: 'info',
        message: extraMatched > 0
          ? `Auto-Match & Adaptive Knowledge berhasil diterapkan (${extraMatched} kolom dipetakan dari referensi historis).`
          : 'Auto-Match & Adaptive Knowledge berhasil diterapkan kembali.',
      });
    }
    setTimeout(() => setPresetFeedback(null), 3500);
  };

  const handleDeleteSelectedPreset = () => {
    if (!selectedPresetId) return;
    const targetPreset = availablePresets.find((p) => String(p.id) === String(selectedPresetId));
    if (!targetPreset) return;
    setDeletePresetModal({ isOpen: true, preset: targetPreset });
  };

  const handleConfirmDeletePreset = async () => {
    const targetPreset = deletePresetModal.preset;
    setDeletePresetModal({ isOpen: false, preset: null });
    if (!targetPreset) return;

    try {
      setIsDeletingPreset(true);
      await deleteMappingPreset(targetPreset.id);
      setPresetFeedback({ type: 'success', message: `Preset "${targetPreset.preset_name}" deleted.` });
      setSelectedPresetId('');
      const res = await getMappingPresets({
        cedant: String(resolvedCedantCode).toLowerCase(),
        cob: String(activeCob).toUpperCase(),
        category: String(activeCategory).toLowerCase(),
      });
      if (res && res.data) {
        const userPresets = res.data.filter(
          (p) => !String(p?.preset_name || '').startsWith('[AUTO-LEARNED]')
        );
        setAvailablePresets(userPresets);
        if (userPresets.length > 0) {
          setSelectedPresetId(String(userPresets[0].id));
        } else {
          setSelectedPresetId('');
        }
      }
    } catch (err) {
      console.error('Failed to delete preset:', err);
      const errMsg = err?.response?.data?.detail || 'Failed to delete mapping preset.';
      setPresetFeedback({ type: 'error', message: errMsg });
    } finally {
      setIsDeletingPreset(false);
      setTimeout(() => setPresetFeedback(null), 4000);
    }
  };

  const handleApplySelectedPreset = () => {
    if (!selectedPresetId) return;
    const targetPreset = availablePresets.find((p) => String(p.id) === String(selectedPresetId));
    if (!targetPreset) return;

    try {
      const parsed = JSON.parse(targetPreset.mapping_json);
      const rawPresetMapping = parsed.mapping || parsed;
      const presetMapping = normalizeIprMapping(rawPresetMapping);
      
      const presetNonIpr = Object.fromEntries(
        Object.entries(parsed.nonIprConfig || {}).filter(([source]) => safeSourceColumns.includes(source))
          .map(([source, cfg]) => [source, {
            enabled: Boolean(cfg?.enabled),
            dbField: sanitizeDbFieldName(cfg?.dbField || source),
            sqlType: cfg?.sqlType || suggestSqlType(source),
          }]),
      );

      const appliedMapping = {};
      Object.keys(presetMapping).forEach((dbField) => {
        // PERTAHANKAN PERIOD KANONIKAL/FILE ASLI (ABAIKAN DARI PRESET)
        if (dbField === 'period') return;
        if (dbField === 'ceded_premium_100' && dualPremiInfo.hasDualColumns) return;

        const srcCol = presetMapping[dbField];
        if (safeSourceColumns.includes(srcCol)) {
          appliedMapping[dbField] = srcCol;
        }
      });

      if (dualPremiInfo.hasDualColumns) {
        if (dualPremiInfo.qsSourceCol && !presetNonIpr[dualPremiInfo.qsSourceCol]) {
          presetNonIpr[dualPremiInfo.qsSourceCol] = {
            enabled: true,
            dbField: 'premi_qs',
            sqlType: 'NUMERIC(28, 6)',
          };
        }
        if (dualPremiInfo.splSourceCol && !presetNonIpr[dualPremiInfo.splSourceCol]) {
          presetNonIpr[dualPremiInfo.splSourceCol] = {
            enabled: true,
            dbField: 'premi_spl',
            sqlType: 'NUMERIC(28, 6)',
          };
        }
      }

      // Pertahankan period asli dari file yang sedang dibuka
      appliedMapping.period = mapping?.period || resolvedPeriodValue;

      if (onMappingChange) onMappingChange(appliedMapping);
      if (onNonIprConfigChange) onNonIprConfigChange(presetNonIpr);

      setPresetFeedback({
        type: 'success',
        message: `Preset "${targetPreset.preset_name}" successfully applied.`,
      });
      setTimeout(() => setPresetFeedback(null), 3500);
    } catch {
      setPresetFeedback({ type: 'error', message: 'Failed to process preset data structure.' });
      setTimeout(() => setPresetFeedback(null), 3500);
    }
  };

  const handleSaveAsPreset = async () => {
    setSaveStatus('saving');
    const defaultName = `${String(activeCedant).toUpperCase()} ${String(activeCob).toUpperCase()} ${String(activeCategory).toUpperCase()} (v${availablePresets.length + 1})`;
    const presetName = window.prompt('Enter a name for this mapping preset:', defaultName);

    if (!presetName || !presetName.trim()) {
      setSaveStatus(null);
      return;
    }

    // KECUALIKAN / HAPUS PERIOD SEBELUM DISIMPAN KE PRESET
    const { period: _ignoredPeriod, ...cleanMappingWithoutPeriod } = mapping || {};

    const payloadJson = JSON.stringify({
      mapping: cleanMappingWithoutPeriod,
      nonIprConfig,
      savedAt: new Date().toISOString(),
    });

    try {
      const res = await saveMappingPreset({
        preset_name: presetName.trim(),
        cedant: String(resolvedCedantCode).toLowerCase(),
        cob: String(activeCob).toUpperCase(),
        category: String(activeCategory).toLowerCase(),
        mapping_json: payloadJson,
      });

      if (res && res.data) {
        setSaveStatus('saved');
        setPresetFeedback({
          type: 'success',
          message: `Preset "${presetName.trim()}" saved successfully.`,
        });
        await loadPresetsList();
        setSelectedPresetId(String(res.data.id));
      } else {
        throw new Error('Failed to save preset');
      }
    } catch {
      try {
        localStorage.setItem(presetKey, payloadJson);
        setSaveStatus('saved_local');
        setPresetFeedback({
          type: 'info',
          message: `Preset saved locally (offline fallback).`,
        });
      } catch {
        setSaveStatus('error');
        setPresetFeedback({ type: 'error', message: 'Failed to save preset.' });
      }
    } finally {
      setTimeout(() => {
        setSaveStatus(null);
        setPresetFeedback(null);
      }, 4000);
    }
  };

  const mappedValues = useMemo(() => new Set(Object.values(mapping || {})), [mapping]);
  const unmappedSourceColumns = useMemo(
    () => safeSourceColumns.filter((c) => !mappedValues.has(c)),
    [safeSourceColumns, mappedValues]
  );

  const enabledNonIprCount = useMemo(() => {
    return unmappedSourceColumns.filter((c) => nonIprConfig?.[c]?.enabled === true).length;
  }, [unmappedSourceColumns, nonIprConfig]);

  // Batch Enable All Non-IPR columns (Apply All)
  const handleEnableAllNonIpr = useCallback(() => {
    onNonIprConfigChange?.((current) => {
      const next = { ...(current || {}) };
      unmappedSourceColumns.forEach((col) => {
        const existing = next[col] || {};
        next[col] = {
          enabled: true,
          dbField: existing.dbField || sanitizeDbFieldName(col),
          sqlType: existing.sqlType || suggestSqlType(col),
        };
      });
      return next;
    });
    setPresetFeedback({
      type: 'success',
      message: `All ${unmappedSourceColumns.length} Non-IPR columns enabled!`,
    });
    setTimeout(() => setPresetFeedback(null), 3000);
  }, [unmappedSourceColumns, onNonIprConfigChange]);

  // Batch Disable All Non-IPR columns (Ga Apply All)
  const handleDisableAllNonIpr = useCallback(() => {
    onNonIprConfigChange?.((current) => {
      const next = { ...(current || {}) };
      unmappedSourceColumns.forEach((col) => {
        const existing = next[col] || {};
        next[col] = {
          ...existing,
          enabled: false,
          dbField: existing.dbField || sanitizeDbFieldName(col),
          sqlType: existing.sqlType || suggestSqlType(col),
        };
      });
      return next;
    });
    setPresetFeedback({
      type: 'info',
      message: 'All Non-IPR columns disabled.',
    });
    setTimeout(() => setPresetFeedback(null), 3000);
  }, [unmappedSourceColumns, onNonIprConfigChange]);

  // Apply Non-IPR to all files in queue
  const handleApplyNonIprToAll = useCallback(() => {
    if (onApplyNonIprToAllFiles) {
      onApplyNonIprToAllFiles(nonIprConfig);
      setPresetFeedback({
        type: 'success',
        message: 'Non-IPR configuration applied to all queued files!',
      });
      setTimeout(() => setPresetFeedback(null), 3500);
    } else if (onApplyToAllFiles) {
      onApplyToAllFiles(mapping, nonIprConfig);
      setPresetFeedback({
        type: 'success',
        message: 'Non-IPR configuration applied to all files!',
      });
      setTimeout(() => setPresetFeedback(null), 3500);
    }
  }, [onApplyNonIprToAllFiles, onApplyToAllFiles, nonIprConfig, mapping]);

  const filteredTargetSchema = useMemo(() => {
    return targetSchema.filter((col) => {
      const isPeriodCol = col.dbField === 'period';
      const val = mapping?.[col.dbField] || (isPeriodCol ? (mapping?.period || resolvedPeriodValue) : '');
      const isMapped = Boolean(val);
      const isRequired = col.required;

      if (filterMode === 'REQUIRED' && !isRequired) return false;
      if (filterMode === 'UNMAPPED' && isMapped) return false;
      if (filterMode === 'MAPPED' && !isMapped) return false;

      if (filterText.trim()) {
        const q = filterText.toLowerCase();
        const labelMatch = (col.iprLabel || '').toLowerCase().includes(q);
        const fieldMatch = (col.dbField || '').toLowerCase().includes(q);
        const sourceMatch = (val || '').toLowerCase().includes(q);
        if (!labelMatch && !fieldMatch && !sourceMatch) return false;
      }

      return true;
    });
  }, [targetSchema, mapping, resolvedPeriodValue, filterMode, filterText]);

  const prepareExportRows = (mappingData, nonIprData, sortOrder = 'MASTER') => {
    const list = [];

    targetSchema.forEach((col, idx) => {
      const isPeriodCol = col.dbField === 'period';
      const sourceCol = mappingData?.[col.dbField] || (isPeriodCol ? (mapping?.period || resolvedPeriodValue) : '');
      const isMapped = Boolean(sourceCol);

      let status = 'OPTIONAL (EMPTY)';
      if (isPeriodCol) status = 'CUSTOM / METADATA';
      else if (isMapped && col.required) status = 'MAPPED (REQUIRED)';
      else if (isMapped && !col.required) status = 'MAPPED (OPTIONAL)';
      else if (!isMapped && col.required) status = 'REQUIRED (UNMAPPED)';

      list.push({
        seq: idx + 1,
        status,
        isMapped,
        isRequired: Boolean(col.required),
        sourceColumn: sourceCol || '[Not Mapped]',
        dbField: col.dbField,
        iprLabel: col.iprLabel,
        requirement: isPeriodCol ? 'CUSTOM' : (col.required ? 'REQUIRED' : 'OPTIONAL'),
        sqlType: col.sqlType,
        schemaType: 'IPR Standard',
        cedant: String(activeCedant).toUpperCase(),
        cob: String(activeCob).toUpperCase(),
        category: String(activeCategory).toUpperCase()
      });
    });

    const mappedColsSet = new Set(Object.values(mappingData || {}));
    const extraCols = safeSourceColumns.filter((c) => !mappedColsSet.has(c));

    extraCols.forEach((col, idx) => {
      const cfg = nonIprData?.[col] || {
        enabled: false,
        dbField: sanitizeDbFieldName(col),
        sqlType: suggestSqlType(col)
      };

      list.push({
        seq: targetSchema.length + idx + 1,
        status: cfg.enabled === true ? 'NON-IPR (ACTIVE)' : 'NON-IPR (INACTIVE)',
        isMapped: cfg.enabled === true,
        isRequired: false,
        sourceColumn: col,
        dbField: sanitizeDbFieldName(cfg.dbField || col),
        iprLabel: `[Additional Column] ${col}`,
        requirement: 'EXTRA',
        sqlType: cfg.sqlType || 'TEXT',
        schemaType: 'Additional Column (Non-IPR)',
        cedant: String(activeCedant).toUpperCase(),
        cob: String(activeCob).toUpperCase(),
        category: String(activeCategory).toUpperCase()
      });
    });

    if (sortOrder === 'PRIORITY') {
      return list.sort((a, b) => {
        if (a.isRequired && !a.isMapped) return -1;
        if (b.isRequired && !b.isMapped) return 1;
        if (a.isMapped && !b.isMapped) return -1;
        if (!a.isMapped && b.isMapped) return 1;
        return a.seq - b.seq;
      });
    }

    return list;
  };

  const generateDelimitedCsv = (rows, delimiter = ';') => {
    const headers = [
      'Sequence No',
      'Mapping Status',
      'Source Column (Raw Excel / Custom)',
      'Target Database Field',
      'IPR Standard Format',
      'Column Requirement',
      'SQL Data Type',
      'Schema Type',
      'Cedant Company',
      'Class of Business (COB)',
      'Transaction Category'
    ];

    const dataRows = rows.map((r) => [
      r.seq,
      r.status,
      r.sourceColumn,
      r.dbField,
      r.iprLabel,
      r.requirement,
      r.sqlType,
      r.schemaType,
      r.cedant,
      r.cob,
      r.category,
    ]);

    return buildCsvContent(headers, dataRows, {
      delimiter,
      includeSepDirective: true,
      includeBom: true,
    });
  };

  const buildExcelHtmlContent = (rows, metadata) => {
    const cedantEsc = escapeHtml(metadata.cedant);
    const cobEsc = escapeHtml(metadata.cob);
    const categoryEsc = escapeHtml(metadata.category);
    const fileNameEsc = escapeHtml(metadata.fileName);
    const sheetEsc = escapeHtml(metadata.sheet);
    const exportDateEsc = escapeHtml(metadata.exportDate);
    const summaryEsc = escapeHtml(metadata.summary);

    return `
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="content-type" content="application/vnd.ms-excel; charset=UTF-8"/>
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>Preset Mapping</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 11pt; }
    table { border-collapse: collapse; width: 100%; }
    .title { font-size: 14pt; font-weight: bold; color: #0664D0; height: 35px; vertical-align: middle; }
    .meta-box { background-color: #F8F9FB; border: 1px solid #E1E6ED; font-size: 9pt; }
    .meta-label { font-weight: bold; color: #697587; padding: 4px 8px; width: 140px; }
    .meta-value { color: #172033; padding: 4px 8px; }
    th { background-color: #0664D0; color: #ffffff; font-weight: bold; border: 1px solid #C8D0DA; padding: 8px 10px; font-size: 10pt; text-align: left; vertical-align: middle; }
    td { border: 1px solid #E1E6ED; padding: 6px 8px; font-size: 10pt; vertical-align: middle; }
    .text-center { text-align: center; }
    .font-mono { font-family: Consolas, 'Courier New', monospace; }
    .badge-terpetakan { background-color: #E7F3EE; color: #1F7A5C; font-weight: bold; }
    .badge-wajib-kosong { background-color: #FBEAEC; color: #C22A3E; font-weight: bold; }
    .badge-opsional { background-color: #FCF1E3; color: #B4690E; }
    .badge-nonipr { background-color: #EAF3FF; color: #0664D0; }
    .badge-otomatis { background-color: #EAF3FF; color: #0664D0; font-weight: bold; }
    .wajib { font-weight: bold; color: #C22A3E; }
    .opsional { color: #697587; }
    .tambahan { color: #0664D0; }
  </style>
</head>
<body>
  <table>
    <tr>
      <td colspan="8" class="title">
        TREATY BORDEREAU - OFFICIAL COLUMN MAPPING SPECIFICATION
      </td>
    </tr>
    <tr class="meta-box">
      <td class="meta-label">Cedant Company:</td>
      <td class="meta-value" colspan="2"><b>${cedantEsc}</b></td>
      <td class="meta-label">Class of Business (COB):</td>
      <td class="meta-value"><b>${cobEsc}</b></td>
      <td class="meta-label">Transaction Category:</td>
      <td class="meta-value" colspan="2"><b>${categoryEsc}</b></td>
    </tr>
    <tr class="meta-box">
      <td class="meta-label">Source File Name:</td>
      <td class="meta-value" colspan="2">${fileNameEsc} (Sheet: ${sheetEsc})</td>
      <td class="meta-label">Export Timestamp:</td>
      <td class="meta-value">${exportDateEsc}</td>
      <td class="meta-label">Completeness Status:</td>
      <td class="meta-value" colspan="2"><b>${summaryEsc}</b></td>
    </tr>
    <tr><td colspan="8" style="height: 12px; border: none;"></td></tr>
    <thead>
      <tr>
        <th scope="col" style="width: 45px; text-align: center;">No</th>
        <th scope="col" style="width: 190px; text-align: center;">Mapping Status</th>
        <th scope="col" style="width: 240px;">Source Column (Excel / Custom)</th>
        <th scope="col" style="width: 210px;">Target Database Field</th>
        <th scope="col" style="width: 250px;">IPR Standard Format</th>
        <th scope="col" style="width: 100px; text-align: center;">Requirement</th>
        <th scope="col" style="width: 120px; text-align: center;">SQL Data Type</th>
        <th scope="col" style="width: 150px; text-align: center;">Schema Type</th>
      </tr>
    </thead>
    <tbody>
      ${rows.map((r) => {
      let statusStyle = 'badge-terpetakan';
      if (r.status.includes('REQUIRED') && !r.isMapped) statusStyle = 'badge-wajib-kosong';
      else if (r.status.includes('CUSTOM')) statusStyle = 'badge-otomatis';
      else if (r.status.includes('OPTIONAL')) statusStyle = 'badge-opsional';
      else if (r.schemaType.includes('Non-IPR')) statusStyle = 'badge-nonipr';

      return `
        <tr>
          <td class="text-center">${escapeHtml(r.seq)}</td>
          <td class="${statusStyle} text-center">${escapeHtml(r.status)}</td>
          <td style="font-weight: 600; color: #172033;">${escapeHtml(r.sourceColumn)}</td>
          <td class="font-mono" style="color: #0664D0; font-weight: 500;">${escapeHtml(r.dbField)}</td>
          <td>${escapeHtml(r.iprLabel)}</td>
          <td class="text-center ${r.requirement === 'CUSTOM' ? 'font-semibold' : (r.isRequired ? 'wajib' : (r.requirement === 'EXTRA' ? 'tambahan' : 'opsional'))}">${escapeHtml(r.requirement)}</td>
          <td class="font-mono text-center" style="font-size: 9pt; color: #6B7686;">${escapeHtml(r.sqlType)}</td>
          <td class="text-center" style="font-size: 9pt; color: #6B7686;">${escapeHtml(r.schemaType)}</td>
        </tr>`;
    }).join('')}
    </tbody>
  </table>
</body>
</html>`;
  };

  const executeDownloadExport = () => {
    let mappingData = mapping;
    let nonIprData = nonIprConfig;
    let title = `PRESET_MAPPING_${String(activeCedant).toUpperCase()}_${String(activeCob).toUpperCase()}_${String(activeCategory).toUpperCase()}`;

    if (exportSourceType === 'PRESET' && selectedPresetId) {
      const targetPreset = availablePresets.find((p) => String(p.id) === String(selectedPresetId));
      if (targetPreset) {
        try {
          const parsed = JSON.parse(targetPreset.mapping_json);
          const savedPresetMapping = parsed.mapping || parsed;
          mappingData = normalizeIprMapping(savedPresetMapping);
          nonIprData = Object.fromEntries(
            Object.entries(parsed.nonIprConfig || {}).map(([source, cfg]) => [source, {
              ...cfg,
              enabled: Boolean(cfg?.enabled),
              dbField: sanitizeDbFieldName(cfg?.dbField || source),
            }]),
          );
          title = `PRESET_${(targetPreset.preset_name || 'MAPPING').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
        } catch {
          // Gagal parse preset JSON
        }
      }
    }

    const rows = prepareExportRows(mappingData, nonIprData, exportSortOrder);
    const dateStr = new Date().toISOString().slice(0, 10);
    const safeTitle = title.replace(/[^a-zA-Z0-9_-]/g, '_');

    const mappedCount = rows.filter((r) => r.isMapped).length;
    const totalCount = rows.length;
    const metadata = {
      cedant: String(activeCedant).toUpperCase(),
      cob: String(activeCob).toUpperCase(),
      category: String(activeCategory).toUpperCase(),
      fileName: fileItem?.name || 'Bordero Document',
      sheet: fileItem?.selectedSheet || '-',
      exportDate: new Date().toLocaleString('en-US'),
      summary: `${mappedCount} of ${totalCount} Columns Mapped (${mappedRequired}/${totalRequired} Required)`
    };

    let blob;
    let fileName;

    if (exportFileFormat === 'XLS') {
      const htmlContent = buildExcelHtmlContent(rows, metadata);
      blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
      fileName = `${safeTitle}_${dateStr}.xls`;
    } else if (exportFileFormat === 'CSV_SEMI') {
      const csvContent = generateDelimitedCsv(rows, ';');
      blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      fileName = `${safeTitle}_SEMICOLON_${dateStr}.csv`;
    } else {
      const csvContent = generateDelimitedCsv(rows, ',');
      blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      fileName = `${safeTitle}_COMMA_${dateStr}.csv`;
    }

    triggerBlobDownload(blob, fileName);

    setIsExportModalOpen(false);
    setPresetFeedback({
      type: 'success',
      message: `Mapping configuration successfully exported: ${fileName}`,
    });
    setTimeout(() => setPresetFeedback(null), 3500);
  };

  const handleDirectExcelDownload = () => {
    const rows = prepareExportRows(mapping, nonIprConfig, 'MASTER');
    const dateStr = new Date().toISOString().slice(0, 10);
    const safeTitle = `MAPPING_${String(activeCedant).toUpperCase()}_${String(activeCob).toUpperCase()}_${String(activeCategory).toUpperCase()}`;

    const mappedCount = rows.filter((r) => r.isMapped).length;
    const totalCount = rows.length;
    const metadata = {
      cedant: String(activeCedant).toUpperCase(),
      cob: String(activeCob).toUpperCase(),
      category: String(activeCategory).toUpperCase(),
      fileName: fileItem?.name || 'Bordero Document',
      sheet: fileItem?.selectedSheet || '-',
      exportDate: new Date().toLocaleString('en-US'),
      summary: `${mappedCount} of ${totalCount} Columns Mapped (${mappedRequired}/${totalRequired} Required)`
    };

    const htmlContent = buildExcelHtmlContent(rows, metadata);
    const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const fileName = `${safeTitle}_${dateStr}.xls`;

    triggerBlobDownload(blob, fileName);

    setPresetFeedback({
      type: 'success',
      message: `Mapping configuration successfully exported to Excel: ${fileName}`,
    });
    setTimeout(() => setPresetFeedback(null), 3500);
  };

  const handleOpenExportModal = (sourceType = 'ACTIVE') => {
    setExportSourceType(sourceType);
    setIsExportModalOpen(true);
  };

  return (
    <div className="bg-[var(--color-surface)] rounded-[var(--radius-surface)] border border-[var(--color-line)] p-5 sm:p-6 space-y-6 font-sans shadow-[var(--shadow-card)]">

      {/* Header Info & File Specs - Cohesive Section Divider */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-5 border-b border-[var(--color-line)]">
        <div className="space-y-2 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-[11px] uppercase tracking-wider text-[var(--color-brand)] bg-[var(--color-brand-soft)] px-2.5 py-1 rounded-[var(--radius-control)] border border-[var(--color-brand-line)]">
              {activeCob.toUpperCase()} {activeCategory.toUpperCase()}
            </span>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-line)]">
              {resolvedCompCode && (
                <>
                  <span className="font-mono text-xs uppercase tracking-wider font-semibold text-[var(--color-brand)]">
                    {resolvedCompCode}
                  </span>
                  <span className="text-[var(--color-line-strong)]">•</span>
                </>
              )}
              <span className="font-sans font-medium text-xs text-[var(--color-ink)]">
                {resolvedCedantName}
              </span>
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-[var(--color-ink)] truncate max-w-md" title={fileItem?.name}>
                {fileItem?.name || 'Bordero Document'}
              </h3>
              {fileItem?.file_id && <FileIdBadge fileId={fileItem.file_id} />}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--color-ink-muted)] flex-wrap">
            <span>Sheet: <strong className="font-mono text-[var(--color-ink)] font-semibold">{fileItem?.selectedSheet || '-'}</strong></span>
            <span>•</span>
            <span>Source Columns: <strong className="text-[var(--color-ink)] font-semibold">{safeSourceColumns.length}</strong></span>
            <span>•</span>
            <span>IPR Target: <strong className="text-[var(--color-ink)] font-semibold">{targetSchema.length} Fields</strong></span>
            <span>•</span>
            <span className={`inline-flex items-center gap-1 font-bold ${
              isComplete ? 'text-[var(--color-valid)]' : 'text-rose-600 dark:text-rose-400'
            }`}>
              {isComplete ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
              <span>Mandatory: {mappedRequired}/{totalRequired}</span>
            </span>
            {isCanonicalSource && (
              <>
                <span>•</span>
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--color-valid-soft)] text-[var(--color-valid)] border border-[var(--color-valid)]/30"
                  title="Berkas teridentifikasi menggunakan struktur format standar IPR / hasil ekspor sistem"
                >
                  <Sparkles className="w-3 h-3 shrink-0" />
                  Format IPR Standar (Auto-Matched)
                </span>
              </>
            )}
            {!isCanonicalSource && adaptiveStatus === 'loading' && (
              <>
                <span>•</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--color-warning-soft)] text-[var(--color-warning)] border border-[var(--color-warning)]/30">
                  <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                  Loading Adaptive Knowledge...
                </span>
              </>
            )}
            {!isCanonicalSource && adaptiveStatus === 'processing' && (
              <>
                <span>•</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)]">
                  <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                  Processing Adaptive Knowledge...
                </span>
              </>
            )}
            {!isCanonicalSource && adaptiveStatus === 'disabled' && (
              <>
                <span>•</span>
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]"
                  title="Auto-Apply Adaptive Knowledge dinonaktifkan di Workspace Settings."
                >
                  <Layers className="w-3 h-3 shrink-0" />
                  Adaptive Knowledge: OFF
                </span>
              </>
            )}
            {!isCanonicalSource && adaptiveStatus === 'done' && (
              <>
                <span>•</span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition-colors ${
                    adaptiveMatchCount > 0
                      ? 'bg-[var(--color-valid-soft)] text-[var(--color-valid)] border-[var(--color-valid)]/30'
                      : 'bg-[var(--color-surface)] text-[var(--color-ink-body)] border-[var(--color-line)] shadow-2xs'
                  }`}
                  title="Pencocokan kolom didukung oleh fitur Adaptive Knowledge dari konfigurasi riwayat mapping."
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      adaptiveMatchCount > 0 ? 'bg-[var(--color-valid)]' : 'bg-[var(--color-valid)]'
                    }`}
                  />
                  <Layers
                    className={`w-3 h-3 shrink-0 ${
                      adaptiveMatchCount > 0 ? 'text-[var(--color-valid)]' : 'text-[var(--color-brand)]'
                    }`}
                  />
                  {adaptiveMatchCount > 0
                    ? `Adaptive Knowledge (${adaptiveMatchCount} Auto-Matched)`
                    : 'Adaptive Knowledge Ready'}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Global Toolbar Buttons */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {onApplyToAllFiles && (
            <Button
              variant="secondary"
              size="sm"
              icon={CopyCheck}
              onClick={() => {
                onApplyToAllFiles(mapping, nonIprConfig);
                setPresetFeedback({
                  type: 'success',
                  message: 'Mapping & Non-IPR configuration applied to all queued files!',
                });
                setTimeout(() => setPresetFeedback(null), 3500);
              }}
              title="Apply this mapping & non-IPR configuration to all queued files"
            >
              Apply to All Files
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCcw}
            loading={adaptiveStatus === 'loading' || adaptiveStatus === 'processing'}
            onClick={handleManualAutoMatch}
            title="Re-run Auto-Match and Adaptive Knowledge"
          >
            {adaptiveStatus === 'loading'
              ? 'Loading Knowledge...'
              : adaptiveStatus === 'processing'
                ? 'Processing...'
                : 'Auto-Match'}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            icon={FileSpreadsheet}
            onClick={handleDirectExcelDownload}
            title="Download column mapping as Excel workbook (.xls)"
          >
            Download .xls
          </Button>
        </div>
      </div>

      {/* Preset Control Bar - Cohesive Section Divider */}
      <div className="space-y-3 pb-5 border-b border-[var(--color-line)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="w-4.5 h-4.5 text-[var(--color-brand)]" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink)]">
                Mapping Presets
              </h4>
              <p className="text-[11px] text-[var(--color-ink-muted)]">
                Load or save verified column mapping presets for {resolvedCedantName}
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-[var(--radius-control)] text-[10px] font-mono font-semibold bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]">
              {availablePresets.length} saved
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={BookmarkCheck}
              onClick={handleSaveAsPreset}
              disabled={saveStatus === 'saving'}
            >
              {saveStatus === 'saving' ? 'Saving...' : 'Save Current as Preset'}
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 flex-wrap sm:flex-nowrap">
            <div className="flex-1 min-w-[220px] max-w-md">
              <DropdownSelect
                value={selectedPresetId}
                onChange={setSelectedPresetId}
                options={presetDropdownOptions}
                icon={BookmarkCheck}
                placeholder={availablePresets.length === 0 ? "No presets saved for this cedant" : "Select mapping preset..."}
                disabled={availablePresets.length === 0}
                searchable={presetDropdownOptions.length > 5}
                searchPlaceholder="Search preset..."
                className="w-full h-9 text-xs font-semibold"
              />
            </div>

            <Button
              variant="primary"
              size="sm"
              icon={Check}
              onClick={handleApplySelectedPreset}
              disabled={availablePresets.length === 0 || !selectedPresetId}
            >
              Apply Preset
            </Button>

            <Button
              variant="secondary"
              size="sm"
              icon={Download}
              onClick={() => handleOpenExportModal('PRESET')}
              disabled={availablePresets.length === 0 || !selectedPresetId}
              title="Download selected preset as Excel / CSV file"
            >
              Export
            </Button>

            <Button
              variant="danger"
              size="sm"
              icon={Trash2}
              onClick={handleDeleteSelectedPreset}
              disabled={availablePresets.length === 0 || !selectedPresetId || isDeletingPreset}
              title="Delete selected mapping preset"
            >
              {isDeletingPreset ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </div>
      </div>

      {/* Adaptive Knowledge Loading & Processing Status Banner */}
      {!isCanonicalSource && (adaptiveStatus === 'loading' || adaptiveStatus === 'processing') && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 rounded-lg border border-[var(--color-brand-line)] bg-[var(--color-brand-soft)]/70 text-[var(--color-brand)] text-xs flex items-center justify-between gap-3 animate-in fade-in duration-150"
        >
          <div className="flex items-center gap-2.5">
            <Loader2 className="w-4 h-4 animate-spin shrink-0 text-[var(--color-brand)]" />
            <div>
              <span className="font-bold block">
                {adaptiveStatus === 'loading'
                  ? 'Loading Adaptive Knowledge...'
                  : 'Processing Adaptive Knowledge...'}
              </span>
              <span className="text-[11px] text-[var(--color-ink-muted)]">
                {adaptiveStatus === 'loading'
                  ? 'Memuat referensi Adaptive Knowledge dari konfigurasi preset dan riwayat mapping...'
                  : 'Memproses dan menyelaraskan pencocokan kolom menggunakan Adaptive Knowledge...'}
              </span>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[var(--color-surface)] text-[var(--color-brand)] border border-[var(--color-brand-line)] shrink-0">
            {adaptiveStatus === 'loading' ? 'Step 1/2: Load' : 'Step 2/2: Process'}
          </span>
        </div>
      )}

      {/* Preset Feedback Toast Banner */}
      {presetFeedback && (
        <div className={`p-3 rounded-lg border text-xs flex items-center gap-2 animate-in fade-in duration-150 ${presetFeedback.type === 'success'
            ? 'bg-[var(--color-valid-soft)] text-[var(--color-valid)] border-[var(--color-valid)]/25'
            : presetFeedback.type === 'error'
              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
              : 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] border-[var(--color-brand-line)]'
          }`}>
          {presetFeedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--color-valid)]" />
          ) : presetFeedback.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          ) : (
            <Sparkles className="w-4 h-4 shrink-0 text-[var(--color-brand)]" />
          )}
          <span className="font-medium">{presetFeedback.message}</span>
        </div>
      )}

      {isUnverifiedSchema && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
          IPR format for Credit Claim is not yet available in the reference document. Columns below are target fields pending IPR verification. Please select mappings manually.
        </div>
      )}

      {/* Header Detection Inspector Bar */}
      {activeSheetLayout && (
        <div className="p-3 rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-sunken)]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-2.5 flex-wrap text-[var(--color-ink-muted)]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-ink)]">
              <Table2 className="w-4 h-4 text-[var(--color-brand)] shrink-0" />
              Header Terdeteksi:
            </span>
            <span className="px-2 py-0.5 rounded bg-[var(--color-surface)] border border-[var(--color-line)] font-mono font-semibold text-[var(--color-ink)]">
              Baris #{(activeSheetLayout.header_row ?? 0) + 1}
            </span>
            <span className="px-2 py-0.5 rounded bg-[var(--color-surface)] border border-[var(--color-line)] font-semibold text-[var(--color-ink)]">
              {activeSheetLayout.depth === 2 ? '2 Baris (Header Bertingkat)' : '1 Baris (Header Tunggal)'}
            </span>
            {activeSheetLayout.numbering_row_skipped && (
              <span className="px-2 py-0.5 rounded bg-[var(--color-valid-soft)] text-[var(--color-valid)] border border-[var(--color-valid)]/30 font-semibold">
                Baris Penomoran (1)(2)(3) Dilewati
              </span>
            )}
            {typeof activeSheetLayout.total_data_rows === 'number' && (
              <span>
                Data: <strong className="text-[var(--color-ink)]">{activeSheetLayout.total_data_rows.toLocaleString()} baris</strong>
              </span>
            )}
          </div>
          {onSheetReinspected && activeRawRows.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              icon={Table2}
              onClick={handleOpenHeaderModal}
            >
              Cek / Ubah Baris Header
            </Button>
          )}
        </div>
      )}

      {/* Table 1 Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
          {[
            { id: 'ALL', label: `All Columns (${targetSchema.length})` },
            { id: 'REQUIRED', label: `Required (${totalRequired})` },
            { id: 'UNMAPPED', label: `Unmapped (${totalRequired - mappedRequired})` },
            { id: 'MAPPED', label: `Mapped (${mappedCount})` },
          ].map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setFilterMode(mode.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border shrink-0 ${
                filterMode === mode.id
                  ? 'bg-[var(--color-brand)] text-white border-[var(--color-brand)] shadow-2xs'
                  : 'bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] border-[var(--color-line)] hover:bg-[var(--color-surface-sunken)]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[200px] max-w-xs">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)]" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Search columns..."
            className="w-full pl-8 pr-7 py-1.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg text-xs font-medium text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20 shadow-2xs"
          />
          {filterText && (
            <button
              type="button"
              onClick={() => setFilterText('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Table 1: IPR Standard Schema with Contrast Highlighting */}
      <div className="border border-[var(--color-line)] rounded-[var(--radius-surface)] overflow-x-auto table-scroll shadow-2xs">
        <table className="w-full text-left border-collapse font-sans text-xs sm:text-[13px]">
          <thead>
            <tr className="bg-[var(--color-surface-sunken)] border-b border-[var(--color-line)] text-[var(--color-ink-muted)] text-[11px] uppercase font-bold tracking-wider">
              <th scope="col" className="py-3 px-3 w-12 text-center border-r border-[var(--color-line)]">No</th>
              <th scope="col" className="py-3 px-4 w-4/12 border-r border-[var(--color-line)]">{isUnverifiedSchema ? 'Target Field (Unverified)' : 'IPR Standard Format'}</th>
              <th scope="col" className="py-3 px-4 w-4/12 border-r border-[var(--color-line)]">Source Column (Excel / Custom)</th>
              <th scope="col" className="py-3 px-4 w-2/12 border-r border-[var(--color-line)]">Target Field</th>
              <th scope="col" className="py-3 px-4 w-2/12">Data Type</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-line)] text-[var(--color-ink)]">
            {filteredTargetSchema.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-xs text-[var(--color-ink-muted)]">
                  No columns found matching &ldquo;{filterText}&rdquo;.
                </td>
              </tr>
            ) : (
              filteredTargetSchema.map((targetCol, idx) => {
                const isPeriodCol = targetCol.dbField === 'period';
                const selectedValue = mapping?.[targetCol.dbField] || (isPeriodCol ? (mapping?.period || resolvedPeriodValue) : '');
                const isMapped = Boolean(selectedValue);
                const isRequired = targetCol.required;

                let rowClass;
                                let badgeElement;

                if (isPeriodCol) {
                  rowClass = 'bg-[var(--color-brand-soft)]/40 hover:bg-[var(--color-brand-soft)]/60 border-l-4 border-l-[var(--color-brand)]';
                  badgeElement = (
                    <span className="px-2 py-0.5 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-semibold text-[10px] shrink-0 border border-[var(--color-brand-line)] flex items-center gap-1 shadow-2xs">
                      <Sparkles className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                      <span>Auto / Custom</span>
                    </span>
                  );
                } else if (isMapped) {
                  rowClass = 'bg-[var(--color-valid-soft)]/50 hover:bg-[var(--color-valid-soft)] border-l-4 border-l-[var(--color-valid)]';
                  badgeElement = (
                    <span className="px-2 py-0.5 rounded-[var(--radius-control)] bg-[var(--color-valid-soft)] text-[var(--color-valid)] font-semibold text-[10px] shrink-0 border border-[var(--color-valid)]/25 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--color-valid)]" />
                      <span>Mapped</span>
                    </span>
                  );
                } else if (isRequired) {
                  rowClass = 'bg-rose-500/10 hover:bg-rose-500/15 border-l-4 border-l-rose-500';
                  badgeElement = (
                    <span className="px-2 py-0.5 rounded-[var(--radius-control)] bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold text-[10px] shrink-0 border border-rose-500/30 flex items-center gap-1 shadow-2xs">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                      <span>REQUIRED</span>
                    </span>
                  );
                } else if (targetCol.dbField === 'ceded_premium_100' && dualPremiInfo.hasDualColumns && !isMapped) {
                  rowClass = 'bg-[var(--color-brand-soft)]/30 hover:bg-[var(--color-brand-soft)]/50 border-l-4 border-l-[var(--color-brand)]';
                  badgeElement = (
                    <span className="px-2 py-0.5 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-semibold text-[10px] shrink-0 border border-[var(--color-brand-line)] flex items-center gap-1 shadow-2xs" title="Dipisahkan ke kolom Non-IPR premi_qs & premi_spl">
                      <Layers className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                      <span>Split: premi_qs &amp; premi_spl</span>
                    </span>
                  );
                } else {
                  rowClass = 'bg-amber-500/5 hover:bg-amber-500/10 border-l-4 border-l-amber-500/30';
                  badgeElement = (
                    <span className="px-2 py-0.5 rounded-[var(--radius-control)] bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium text-[10px] shrink-0 border border-amber-500/20">
                      Optional (Empty)
                    </span>
                  );
                }

                return (
                  <tr key={targetCol.dbField} className={`transition-colors ${rowClass}`}>
                    <td className="py-3 px-3 text-center font-mono text-xs text-[var(--color-ink-muted)] font-semibold border-r border-[var(--color-line)]">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4 border-r border-[var(--color-line)]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--color-ink)]">{targetCol.iprLabel}</span>
                        {badgeElement}
                      </div>
                    </td>

                    <td className="py-3 px-4 border-r border-[var(--color-line)]">
                      {isPeriodCol ? (
                        <div className="flex flex-col gap-1">
                          <input
                            type="text"
                            value={mapping?.period !== undefined ? mapping.period : resolvedPeriodValue}
                            onChange={(e) => handleSelectField('period', e.target.value)}
                            placeholder="e.g. Q2 2025 - MAREIN v33233"
                            className="w-full py-2 px-3 bg-[var(--color-surface)] border border-[var(--color-brand-line)] rounded-[var(--radius-control)] text-xs font-semibold text-[var(--color-brand)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/30 shadow-2xs"
                          />
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <SourceSelect
                            field={targetCol.dbField}
                            value={selectedValue}
                            options={sourceDropdownOptions}
                            status={isMapped ? 'success' : isRequired ? 'danger' : 'warning'}
                            onSelect={handleSelectField}
                          />
                          {isMapped && (() => {
                            const detail = activeColumnDetailsMap.get(selectedValue);
                            const sanityWarn = hasTypeSanityWarning(targetCol.sqlType, detail);
                            if (!sanityWarn) return null;
                            return (
                              <span className="inline-flex items-center gap-1 text-[10px] text-amber-700 dark:text-amber-300 font-semibold">
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                {sanityWarn}
                              </span>
                            );
                          })()}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 border-r border-[var(--color-line)]">
                      <span className="font-mono text-xs text-[var(--color-brand)] font-medium truncate block">
                        {targetCol.dbField}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span className="font-mono text-xs text-[var(--color-ink-muted)]">
                        {targetCol.sqlType}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Table 2: Non-IPR Additional Columns */}
      {unmappedSourceColumns.length > 0 && (
        <div className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--color-line)]">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-[var(--color-ink)] text-sm sm:text-base flex items-center gap-2">
                  <PlusCircle className="w-4 h-4 text-[var(--color-brand)]" />
                  Additional Source Columns (Non-IPR)
                </h4>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                  enabledNonIprCount > 0
                    ? 'bg-[var(--color-valid-soft)] text-[var(--color-valid)] border-[var(--color-valid)]/25'
                    : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]'
                }`}>
                  {enabledNonIprCount} / {unmappedSourceColumns.length} Active
                </span>
              </div>
              <p className="text-[11px] text-[var(--color-ink-muted)]">
                Raw Excel columns not mapped to standard IPR. Enable to include them in the target dataset.
              </p>
            </div>

            {/* Quick Actions for Non-IPR */}
            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <button
                type="button"
                onClick={handleEnableAllNonIpr}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-valid-soft)] hover:bg-[var(--color-valid-soft)]/80 text-[var(--color-valid)] border border-[var(--color-valid)]/30 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
                title="Enable all extra columns in this file"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Enable All</span>
              </button>

              <button
                type="button"
                onClick={handleDisableAllNonIpr}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] hover:bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] border border-[var(--color-line)] text-xs font-semibold transition-all cursor-pointer"
                title="Disable all extra columns in this file"
              >
                <MinusCircle className="w-3.5 h-3.5" />
                <span>Disable All</span>
              </button>

              {onApplyNonIprToAllFiles && (
                <button
                  type="button"
                  onClick={handleApplyNonIprToAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] hover:bg-[var(--color-brand)]/20 text-[var(--color-brand)] border border-[var(--color-brand-line)] text-xs font-semibold transition-all cursor-pointer shadow-2xs"
                  title="Apply Non-IPR enable/disable configuration to all files in queue"
                >
                  <CopyCheck className="w-3.5 h-3.5" />
                  <span>Apply to All Files</span>
                </button>
              )}
            </div>
          </div>

          {unmappedSourceColumns.some(isUntitledColumn) && (
            <p className="rounded-[var(--radius-control)] border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
              There are untitled Excel columns containing data. Their relative positions are preserved from the original file. They will not be imported unless enabled and assigned a target field name.
            </p>
          )}

          <div className="border border-[var(--color-line)] rounded-[var(--radius-surface)] overflow-x-auto table-scroll shadow-2xs">
            <table className="w-full text-left border-collapse text-xs sm:text-[13px] font-sans">
              <thead>
                <tr className="bg-[var(--color-surface-sunken)] border-b border-[var(--color-line)] text-[var(--color-ink-muted)] text-[11px] uppercase font-bold tracking-wider">
                  <th scope="col" className="py-3 px-3 w-12 text-center border-r border-[var(--color-line)]">No</th>
                  <th scope="col" className="py-3 px-4 w-1/12 text-center border-r border-[var(--color-line)]">
                    <div className="flex items-center justify-center gap-1">
                      <span>Status</span>
                      <button
                        type="button"
                        onClick={enabledNonIprCount === unmappedSourceColumns.length ? handleDisableAllNonIpr : handleEnableAllNonIpr}
                        title={enabledNonIprCount === unmappedSourceColumns.length ? "Disable all columns" : "Enable all columns"}
                        className="p-0.5 text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] transition-colors cursor-pointer"
                      >
                        {enabledNonIprCount === unmappedSourceColumns.length ? (
                          <ToggleRight className="w-4 h-4 text-[var(--color-valid)]" />
                        ) : (
                          <ToggleLeft className="w-4 h-4 text-[var(--color-line-strong)]" />
                        )}
                      </button>
                    </div>
                  </th>
                  <th scope="col" className="py-3 px-4 w-4/12 border-r border-[var(--color-line)]">Source Column (Raw Excel)</th>
                  <th scope="col" className="py-3 px-4 w-4/12 border-r border-[var(--color-line)]">Target Field</th>
                  <th scope="col" className="py-3 px-4 w-3/12">Data Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-line)] text-[var(--color-ink)]">
                {unmappedSourceColumns.map((col, idx) => {
                  const cfg = nonIprConfig[col] || {
                    enabled: false,
                    dbField: sanitizeDbFieldName(col),
                    sqlType: suggestSqlType(col),
                  };

                  const isEnabled = cfg.enabled === true;

                  return (
                    <tr key={col} className={`transition-colors ${isEnabled ? 'bg-[var(--color-valid-soft)]/50 hover:bg-[var(--color-valid-soft)] border-l-2 border-l-[var(--color-valid)]' : 'bg-[var(--color-surface-sunken)]/30 opacity-60 hover:opacity-85'}`}>
                      <td className="py-3 px-3 text-center font-mono text-xs text-[var(--color-ink-muted)] font-medium border-r border-[var(--color-line)]">
                        {targetSchema.length + idx + 1}
                      </td>
                      <td className="py-3 px-4 text-center border-r border-[var(--color-line)]">
                        <button
                          type="button"
                          aria-label={isEnabled ? `Disable extra column ${col}` : `Enable extra column ${col}`}
                          aria-pressed={isEnabled}
                          onClick={() => handleUpdateNonIprField(col, 'enabled', !isEnabled)}
                          className="text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors cursor-pointer"
                        >
                          {isEnabled ? (
                            <ToggleRight className="w-6 h-6 text-[var(--color-valid)]" />
                          ) : (
                            <ToggleLeft className="w-6 h-6 text-[var(--color-line-strong)]" />
                          )}
                        </button>
                      </td>

                      <td className="py-3 px-4 border-r border-[var(--color-line)] text-[var(--color-ink)] font-medium">
                        {sourceColumnLabel(col)}
                      </td>

                      <td className="py-3 px-4 border-r border-[var(--color-line)]">
                        <input
                          type="text"
                          value={cfg.dbField}
                          onChange={(e) => handleUpdateNonIprField(col, 'dbField', e.target.value)}
                          onBlur={(e) => handleUpdateNonIprField(col, 'dbField', sanitizeDbFieldName(e.target.value))}
                          disabled={!isEnabled}
                          className="w-full py-2 px-3 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-xs font-mono text-[var(--color-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20 disabled:bg-[var(--color-surface-sunken)] disabled:text-[var(--color-ink-muted)] shadow-2xs"
                        />
                      </td>

                      <td className="py-3 px-4">
                        <DropdownSelect
                          value={cfg.sqlType}
                          onChange={(val) => handleUpdateNonIprField(col, 'sqlType', val)}
                          disabled={!isEnabled}
                          options={SQL_TYPE_OPTIONS}
                          searchable={false}
                          className="w-38 h-8 text-xs font-mono font-semibold"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Export Preset / Mapping (Excel & CSV) */}
      {isExportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 dark:bg-black/65 font-sans animate-in fade-in duration-150">
          <div className="w-full max-w-xl bg-[var(--color-surface)] rounded-xl border border-[var(--color-line)] shadow-[0_20px_40px_-12px_rgba(15,23,42,0.22),0_4px_12px_-2px_rgba(15,23,42,0.08)] overflow-hidden flex flex-col max-h-[90vh] saas-popover-enter">

            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[var(--color-line)] flex items-center justify-between bg-[var(--color-surface)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)] flex items-center justify-center shadow-[var(--shadow-raised)]">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-[length:var(--text-lead)] font-bold text-[var(--color-ink)]">
                    Export Preset & Mapping Configuration
                  </h3>
                  <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] mt-0.5">
                    Download structured mapping configuration with standardized column formatting.
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close export dialog"
                onClick={() => setIsExportModalOpen(false)}
                className="p-2 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] rounded-[var(--radius-control)] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-5 overflow-y-auto">

              {/* Document Summary Info */}
              <div className="bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-control)] p-3.5 flex flex-wrap items-center justify-between gap-2 text-[length:var(--text-caption)]">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[var(--color-ink)]">{String(activeCedant).toUpperCase()}</span>
                  <span className="text-[var(--color-line-strong)]">•</span>
                  <span className="font-medium text-[var(--color-ink-body)]">{activeCob.toUpperCase()} {activeCategory.toUpperCase()}</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium text-[var(--color-valid)] bg-[var(--color-valid-soft)] px-2.5 py-1 rounded-[var(--radius-control)] border border-[var(--color-valid)]/30 text-[length:var(--text-caption)]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{mappedRequired} / {totalRequired} Mandatory Columns Mapped</span>
                </div>
              </div>

              {/* Source Selection */}
              {availablePresets.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-[length:var(--text-caption)] font-bold text-[var(--color-ink)] uppercase tracking-wider">
                    Configuration Source
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setExportSourceType('ACTIVE')}
                      className={`p-3 rounded-[var(--radius-control)] border text-left transition-all cursor-pointer ${exportSourceType === 'ACTIVE'
                          ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)] ring-2 ring-[var(--color-brand)]/20'
                          : 'bg-[var(--color-surface)] border-[var(--color-line)] hover:bg-[var(--color-surface-sunken)]'
                        }`}
                    >
                      <p className="font-semibold text-[length:var(--text-caption)] text-[var(--color-ink)]">Active On-Screen Mapping</p>
                      <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] mt-0.5">Matches current on-screen field mapping</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExportSourceType('PRESET')}
                      disabled={!selectedPresetId}
                      className={`p-3 rounded-[var(--radius-control)] border text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${exportSourceType === 'PRESET'
                          ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)] ring-2 ring-[var(--color-brand)]/20'
                          : 'bg-[var(--color-surface)] border-[var(--color-line)] hover:bg-[var(--color-surface-sunken)]'
                        }`}
                    >
                      <p className="font-semibold text-[length:var(--text-caption)] text-[var(--color-ink)] truncate">
                        Selected Saved Preset
                      </p>
                      <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] mt-0.5 truncate">
                        {availablePresets.find(p => String(p.id) === String(selectedPresetId))?.preset_name || 'Select a preset in dropdown'}
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {/* Format Selection */}
              <div className="space-y-2">
                <label className="text-[length:var(--text-caption)] font-bold text-[var(--color-ink)] uppercase tracking-wider">
                  Select File Format
                </label>

                <div className="space-y-2">
                  {/* Format 1: Excel Spreadsheet */}
                  <label className={`flex items-start gap-3 p-3.5 rounded-[var(--radius-control)] border cursor-pointer transition-all ${exportFileFormat === 'XLS'
                      ? 'bg-[var(--color-valid-soft)] border-[var(--color-valid)] ring-2 ring-[var(--color-valid)]/20'
                      : 'bg-[var(--color-surface)] border-[var(--color-line)] hover:bg-[var(--color-surface-sunken)]'
                    }`}>
                    <input
                      type="radio"
                      name="exportFormat"
                      checked={exportFileFormat === 'XLS'}
                      onChange={() => setExportFileFormat('XLS')}
                      className="mt-0.5 text-[var(--color-valid)] focus:ring-[var(--color-valid)] cursor-pointer"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[length:var(--text-caption)] text-[var(--color-ink)]">Microsoft Excel Workbook (.xls)</span>
                        <span className="bg-[var(--color-valid-soft)] text-[var(--color-valid)] text-[length:var(--text-caption)] font-bold px-2 py-0.5 rounded-[var(--radius-control)] border border-[var(--color-valid)]/30">
                          RECOMMENDED
                        </span>
                      </div>
                      <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] mt-0.5 leading-relaxed">
                        Standardized presentation with brand styling, table gridlines, color-coded status badges, and <b>100% automated column separation</b> in Excel.
                      </p>
                    </div>
                  </label>

                  {/* Format 2: CSV Semicolon (;) */}
                  <label className={`flex items-start gap-3 p-3.5 rounded-[var(--radius-control)] border cursor-pointer transition-all ${exportFileFormat === 'CSV_SEMI'
                      ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)] ring-2 ring-[var(--color-brand)]/20'
                      : 'bg-[var(--color-surface)] border-[var(--color-line)] hover:bg-[var(--color-surface-sunken)]'
                    }`}>
                    <input
                      type="radio"
                      name="exportFormat"
                      checked={exportFileFormat === 'CSV_SEMI'}
                      onChange={() => setExportFileFormat('CSV_SEMI')}
                      className="mt-0.5 text-[var(--color-brand)] focus:ring-[var(--color-brand)] cursor-pointer"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[length:var(--text-caption)] text-[var(--color-ink)]">Semicolon-Delimited CSV (;) - Regional Standard</span>
                        <span className="bg-[var(--color-brand-soft)] text-[var(--color-brand)] text-[length:var(--text-caption)] font-bold px-2 py-0.5 rounded-[var(--radius-control)] border border-[var(--color-brand-line)]">
                          EXCEL WINDOWS
                        </span>
                      </div>
                      <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] mt-0.5 leading-relaxed">
                        Uses semicolon (<code>;</code>) delimiter with <code>sep=;</code> directive for native Excel Windows parsing without column concatenation.
                      </p>
                    </div>
                  </label>

                  {/* Format 3: CSV Comma (,) */}
                  <label className={`flex items-start gap-3 p-3.5 rounded-[var(--radius-control)] border cursor-pointer transition-all ${exportFileFormat === 'CSV_COMMA'
                      ? 'bg-[var(--color-surface-sunken)] border-[var(--color-line-strong)] ring-2 ring-[var(--color-line-strong)]/20'
                      : 'bg-[var(--color-surface)] border-[var(--color-line)] hover:bg-[var(--color-surface-sunken)]'
                    }`}>
                    <input
                      type="radio"
                      name="exportFormat"
                      checked={exportFileFormat === 'CSV_COMMA'}
                      onChange={() => setExportFileFormat('CSV_COMMA')}
                      className="mt-0.5 text-[var(--color-ink-body)] focus:ring-[var(--color-ink-muted)] cursor-pointer"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[length:var(--text-caption)] text-[var(--color-ink)]">Standard Comma-Delimited CSV (,) - Universal / Google Sheets</span>
                        <span className="bg-[var(--color-surface-sunken)] text-[var(--color-ink-body)] text-[length:var(--text-caption)] font-semibold px-2 py-0.5 rounded-[var(--radius-control)] border border-[var(--color-line)]">
                          RFC 4180
                        </span>
                      </div>
                      <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] mt-0.5 leading-relaxed">
                        Standard comma separator with UTF-8 BOM encoding, optimized for Google Sheets, Python Pandas, and automated data workflows.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Row Ordering */}
              <div className="space-y-1.5">
                <label className="text-[length:var(--text-caption)] font-bold text-[var(--color-ink)] uppercase tracking-wider">
                  Column Ordering
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className={`p-3 rounded-[var(--radius-control)] border flex items-center gap-2.5 cursor-pointer text-[length:var(--text-caption)] ${exportSortOrder === 'MASTER' ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)] font-semibold text-[var(--color-brand)] ring-2 ring-[var(--color-brand)]/20' : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink-body)] hover:bg-[var(--color-surface-sunken)]'
                    }`}>
                    <input
                      type="radio"
                      name="sortOrder"
                      checked={exportSortOrder === 'MASTER'}
                      onChange={() => setExportSortOrder('MASTER')}
                      className="cursor-pointer text-[var(--color-brand)]"
                    />
                    <span>IPR Master Sequence (1 - 51) [Canonical]</span>
                  </label>

                  <label className={`p-3 rounded-[var(--radius-control)] border flex items-center gap-2.5 cursor-pointer text-[length:var(--text-caption)] ${exportSortOrder === 'PRIORITY' ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)] font-semibold text-[var(--color-brand)] ring-2 ring-[var(--color-brand)]/20' : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink-body)] hover:bg-[var(--color-surface-sunken)]'
                    }`}>
                    <input
                      type="radio"
                      name="sortOrder"
                      checked={exportSortOrder === 'PRIORITY'}
                      onChange={() => setExportSortOrder('PRIORITY')}
                      className="cursor-pointer text-[var(--color-brand)]"
                    />
                    <span>Priority: Required & Mapped First</span>
                  </label>
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-[var(--color-line)] flex items-center justify-end gap-3 bg-[var(--color-surface-sunken)]">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsExportModalOpen(false)}
              >
                Cancel
              </Button>

              <Button
                variant="primary"
                size="sm"
                icon={Download}
                onClick={executeDownloadExport}
              >
                Download File Now
              </Button>
            </div>

          </div>
        </div>
      )}
      {/* Built-in Modal: Header Row & Depth Override */}
      <Modal
        open={headerModalOpen}
        onClose={() => setHeaderModalOpen(false)}
        title="Cek & Ubah Baris Header"
        description={`Sheet "${fileItem?.selectedSheet || '-'}" — Klik baris yang merupakan header kolom utama agar data tidak bergeser.`}
        size="lg"
        footer={
          <div className="flex items-center justify-between gap-3 w-full">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-[var(--color-ink-muted)]">Struktur Header:</span>
              {[
                { val: 1, label: '1 Baris (Tunggal)' },
                { val: 2, label: '2 Baris (Bertingkat)' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setDraftHeaderDepth(opt.val)}
                  className={`px-2.5 py-1 rounded-md border text-xs font-semibold cursor-pointer transition-colors ${
                    draftHeaderDepth === opt.val
                      ? 'bg-[var(--color-brand)] text-white border-[var(--color-brand)]'
                      : 'bg-[var(--color-surface)] text-[var(--color-ink-muted)] border-[var(--color-line)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => setHeaderModalOpen(false)}>
                Batal
              </Button>
              <Button
                variant="primary"
                loading={isReinspecting}
                onClick={handleApplyHeaderOverride}
              >
                Terapkan & Pindai Ulang
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="text-xs text-[var(--color-ink-muted)]">
            Baris terpilih: <strong className="text-[var(--color-brand)] font-mono">Baris #{draftHeaderRow + 1}</strong>
            {draftHeaderDepth === 2 && (
              <span> + subheader <strong className="text-[var(--color-brand)] font-mono">Baris #{draftHeaderRow + 2}</strong></span>
            )}
          </div>
          <div className="border border-[var(--color-line)] rounded-lg overflow-auto max-h-[360px]">
            <table className="w-full text-left border-collapse text-[11px] font-mono">
              <tbody>
                {activeRawRows.map((rowVals, rIdx) => {
                  const isMainHeader = rIdx === draftHeaderRow;
                  const isSubHeader = draftHeaderDepth === 2 && rIdx === draftHeaderRow + 1;
                  return (
                    <tr
                      key={rIdx}
                      onClick={() => setDraftHeaderRow(rIdx)}
                      className={`cursor-pointer border-b border-[var(--color-line)] transition-colors ${
                        isMainHeader
                          ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-bold'
                          : isSubHeader
                            ? 'bg-amber-500/15 text-amber-800 dark:text-amber-200 font-semibold'
                            : 'hover:bg-[var(--color-surface-sunken)] text-[var(--color-ink)]'
                      }`}
                    >
                      <td className="py-1.5 px-2.5 border-r border-[var(--color-line)] whitespace-nowrap sticky left-0 bg-inherit">
                        #{rIdx + 1} {isMainHeader ? '(Header)' : isSubHeader ? '(Sub)' : ''}
                      </td>
                      {(rowVals || []).slice(0, 15).map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className="py-1.5 px-2 border-r border-[var(--color-line)] max-w-[160px] truncate"
                          title={String(cell || '')}
                        >
                          {cell || <span className="opacity-30">—</span>}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>

      {/* Built-in Modal: Delete Preset Confirmation */}
      <Modal
        open={deletePresetModal.isOpen}
        onClose={() => setDeletePresetModal({ isOpen: false, preset: null })}
        title="Delete Mapping Preset"
        description="Confirm removal of saved mapping template"
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setDeletePresetModal({ isOpen: false, preset: null })}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmDeletePreset}>
              Yes, Delete
            </Button>
          </div>
        }
      >
        <p className="py-2 text-[length:var(--text-body-sm)] text-[var(--color-ink)] leading-relaxed">
          Delete preset <strong>&quot;{deletePresetModal.preset?.preset_name}&quot;</strong>? This action cannot be undone.
        </p>
      </Modal>
    </div>
  );
}