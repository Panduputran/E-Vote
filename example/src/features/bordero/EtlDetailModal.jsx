import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  AlertTriangle,
  Shield,
  Copy,
  Check,
  Download,
  ExternalLink,
} from 'lucide-react';
import {
  Modal,
  Button,
  Tabs,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Badge,
  CobBadge,
} from '../../components/ui';
import { getIprSchema } from '../../data/iprMasterData';
import { formatVersionLabel } from '../../utils/versionUtils';
import { formatExactDecimal, isZeroDecimal } from '../../utils/formatDecimal';

export default function EtlDetailModal({ log, isOpen, onClose }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [copiedLog, setCopiedLog] = useState(false);

  if (!isOpen || !log) return null;

  const handleOpenInWizard = () => {
    try {
      const configToSave = {
        cedantCode: log.cedant_code,
        cedantName: log.cedant_name,
        cob: log.cob,
        category: log.category,
        period: log.period,
        iprMapping: iprMappings,
        nonIprMapping: nonIprMappings,
      };
      sessionStorage.setItem('pending_remap_config', JSON.stringify(configToSave));
    } catch {
      // storage fallback
    }
    onClose();
    navigate('/upload-bordero');
  };

  const isSuccess = (log.status || '').toLowerCase() === 'success';

  let parsedMapping = null;
  if (log.mapping_config) {
    try {
      parsedMapping =
        typeof log.mapping_config === 'string'
          ? JSON.parse(log.mapping_config)
          : log.mapping_config;
    } catch {
      parsedMapping = null;
    }
  }

  const iprMappings = parsedMapping?.ipr_mapping || {};
  const nonIprMappings = parsedMapping?.non_ipr_mapping || {};
  const archivedVersion = parsedMapping?.archived_version || null;
  const recon = parsedMapping?.reconciliation || null;
  const reconMetrics = recon?.financial_metrics
    ? Object.entries(recon.financial_metrics)
    : [];
  const iprEntries = Object.entries(iprMappings).filter(([, v]) => Boolean(v));
  const nonIprEntries = Object.entries(nonIprMappings);
  const tableName = String(log.target_table || '').toLowerCase();
  const cob = log.cob || (tableName.endsWith('_credit') ? 'CREDIT' : 'FIRE');
  const category =
    log.category || (tableName.startsWith('claim_') ? 'CLAIM' : 'PREMIUM');
  const iprFields = new Map(
    getIprSchema(cob, category).map((field) => [field.dbField.toLowerCase(), field])
  );
  const getIprField = (dbField) =>
    iprFields.get(String(dbField).toLowerCase().trim());

  const fileId =
    parsedMapping?.file_id ||
    (() => {
      const m = (log.technical_log || '').match(
        /berkas:\s*(file_[a-zA-Z0-9_-]+|[a-f0-9-]{36})/
      );
      return m ? m[1] : null;
    })();

  const formatDate = (isoString) => {
    if (!isoString) return '-';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
    } catch {
      return isoString;
    }
  };

  const handleCopyLog = () => {
    const textToCopy =
      log.technical_log ||
      `[INFO] Import Execution ID #${log.id}\n[INFO] Cedant: ${log.cedant_name || log.cedant_code}\n[INFO] Target Dataset: ${log.target_table}\n[INFO] Rows Loaded: ${log.rows_inserted}\n[INFO] Duration: ${log.duration_ms || '-'} ms\n[STATUS] Finished with status: ${log.status.toUpperCase()}`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedLog(true);
    setTimeout(() => setCopiedLog(false), 2000);
  };

  const handleExportMappingCsv = () => {
    try {
      const headers = [
        'No',
        'Original Source Column',
        'IPR Standard Field',
        'Mapping Status',
        'Target Field',
        'Data Type',
        'Schema Type',
      ];

      const cleanCell = (val) => {
        if (val === null || val === undefined) return '';
        const str = String(val).trim();
        if (str.includes(';') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      const rows = [];
      let counter = 1;

      iprEntries.forEach(([dbField, sourceCol]) => {
        const iprField = getIprField(dbField);
        rows.push(
          [
            counter++,
            cleanCell(sourceCol),
            cleanCell(iprField?.iprLabel || dbField),
            'MAPPED',
            cleanCell(dbField),
            cleanCell(iprField?.sqlType || ''),
            iprField?.verified === false
              ? 'IPR Unverified'
              : iprField
              ? 'IPR Standard'
              : 'Unknown IPR Field',
          ].join(';')
        );
      });

      nonIprEntries.forEach(([sourceCol, cfg]) => {
        rows.push(
          [
            counter++,
            cleanCell(sourceCol),
            cleanCell(`Non-IPR Custom (${cfg?.dbField || cfg})`),
            'INCLUDED',
            cleanCell(cfg?.dbField || cfg),
            cleanCell(cfg?.sqlType || 'TEXT'),
            'Non-IPR (Custom)',
          ].join(';')
        );
      });

      const csvContent =
        '\uFEFF' + ['sep=;', headers.map(cleanCell).join(';'), ...rows].join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const targetTable = log.target_table || 'MAPPING';
      link.setAttribute(
        'download',
        `MAPPING_CONFIG_${targetTable}_${log.id}_${Date.now()}.csv`
      );
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      // Export fallback silent
    }
  };

  const tabItems = [
    { value: 'overview', label: 'Execution Overview' },
    ...(reconMetrics.length > 0
      ? [{ value: 'reconciliation', label: `Financial Reconciliation (${reconMetrics.length})` }]
      : []),
    {
      value: 'mapping',
      label: `Column Mapping (${iprEntries.length + nonIprEntries.length})`,
    },
    { value: 'logs', label: 'Diagnostic Logs' },
  ];

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="xl"
      title={
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-[var(--radius-control)] flex items-center justify-center border shrink-0 ${
              isSuccess
                ? 'bg-[var(--color-valid-soft)] text-[var(--color-valid)] border-[var(--color-valid)]/30'
                : 'bg-[var(--color-danger-soft)] text-[var(--color-danger)] border-[var(--color-danger)]/30'
            }`}
          >
            {isSuccess ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <AlertTriangle className="w-5 h-5" />
            )}
          </div>
          <div className="flex items-center gap-2">
            <span>Import Execution Details #{log.id}</span>
            <Badge tone={isSuccess ? 'valid' : 'danger'}>
              {isSuccess ? 'Success' : 'Failed'}
            </Badge>
          </div>
        </div>
      }
      description={`${log.cedant_name || log.cedant_code?.toUpperCase()} • ${log.target_table}`}
      footer={
        <div className="flex items-center justify-between w-full">
          {!isSuccess ? (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={copiedLog ? Check : Copy}
                onClick={handleCopyLog}
              >
                {copiedLog ? 'Copied' : 'Copy Error Details'}
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={ExternalLink}
                onClick={handleOpenInWizard}
              >
                Fix in Upload Wizard
              </Button>
            </div>
          ) : (
            <div />
          )}
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <Tabs items={tabItems} value={activeTab} onChange={setActiveTab} />

        {/* TAB 1: EXECUTION OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {!isSuccess && log.error_message && (
              <div className="p-4 rounded-[var(--radius-control)] bg-[var(--color-danger-soft)] border border-[var(--color-danger)]/25 text-[var(--color-danger)] space-y-1">
                <div className="flex items-center gap-2 font-semibold text-[length:var(--text-body-sm)]">
                  <AlertTriangle className="w-4 h-4 text-[var(--color-danger)]" />
                  <span>Execution Error Message:</span>
                </div>
                <p className="text-[length:var(--text-caption)] font-mono bg-[var(--color-surface)] p-2.5 rounded-[var(--radius-control)] border border-[var(--color-danger)]/20 whitespace-pre-wrap">
                  {log.error_message}
                </p>
              </div>
            )}

            {archivedVersion?.version_no && (
              <div className="p-3.5 rounded-[var(--radius-card)] bg-[var(--color-valid-soft)] border border-[var(--color-valid)]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <div className="font-semibold text-[var(--color-valid)] flex items-center gap-2">
                    <span>Historical Period Snapshot Saved</span>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--color-surface)] border border-[var(--color-valid)]/25" title={archivedVersion.version_code}>
                      {formatVersionLabel(archivedVersion)}
                    </span>
                  </div>
                  <p className="text-[var(--color-ink-body)]">
                    {(archivedVersion.row_count || 0).toLocaleString('en-US')} rows for period{' '}
                    <strong>{archivedVersion.period}</strong> were safely archived prior to overwrite.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={ExternalLink}
                  onClick={() => {
                    onClose();
                    const p = new URLSearchParams({
                      tab: 'versions',
                      table: archivedVersion.source_table || log.target_table || '',
                    });
                    if (archivedVersion.period || log.period) {
                      p.set('period', archivedVersion.period || log.period);
                    }
                    navigate(`/history?${p.toString()}`);
                  }}
                >
                  Open in Data Versions
                </Button>
              </div>
            )}

            {/* Metric Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-card)]">
                <span className="text-[length:var(--text-caption)] font-medium text-[var(--color-ink-muted)] block mb-1">
                  Rows Loaded
                </span>
                <span className="text-xl font-bold text-[var(--color-ink)] font-mono tabular-nums">
                  {(Number(log.rows_inserted) || 0).toLocaleString('en-US')}
                </span>
              </div>

              <div className="p-4 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-card)]">
                <span className="text-[length:var(--text-caption)] font-medium text-[var(--color-ink-muted)] block mb-1">
                  Duration
                </span>
                <span className="text-xl font-bold text-[var(--color-ink)] font-mono tabular-nums">
                  {log.duration_ms ? `${log.duration_ms} ms` : '-'}
                </span>
              </div>

              <div className="p-4 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-card)]">
                <span className="text-[length:var(--text-caption)] font-medium text-[var(--color-ink-muted)] block mb-1">
                  Class of Business & Category
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <CobBadge cob={log.cob} />
                  <Badge tone={String(log.category || '').toLowerCase().includes('premi') ? 'premi' : 'claim'}>
                    {String(log.category || '').toLowerCase().includes('premi') ? 'Premium' : 'Claims'}
                  </Badge>
                </div>
              </div>

              <div className="p-4 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-card)]">
                <span className="text-[length:var(--text-caption)] font-medium text-[var(--color-ink-muted)] block mb-1">
                  Reporting Period
                </span>
                <span className="text-[length:var(--text-body-sm)] font-semibold text-[var(--color-ink)] block font-mono">
                  {log.period || '-'}
                </span>
              </div>
            </div>

            {/* Operator Attribution Card */}
            <div className="p-4 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-card)] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)] flex items-center justify-center font-bold text-sm shrink-0">
                  {(log.uploaded_by || 'A').charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[length:var(--text-body-sm)] font-semibold text-[var(--color-ink)]">
                      {log.uploaded_by || 'Administrator'}
                    </span>
                    <Badge tone="neutral">{log.user_role || 'operator'}</Badge>
                  </div>
                  <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] mt-0.5">
                    {log.user_email ? log.user_email : 'Authenticated Workspace Operator'}
                  </p>
                </div>
              </div>

              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-control)] text-[var(--color-ink-muted)] text-[length:var(--text-caption)]">
                <Shield className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                <span className="font-medium text-[var(--color-ink)]">Verified Audit</span>
              </div>
            </div>

            {/* Detail List */}
            <div className="border border-[var(--color-line)] rounded-[var(--radius-card)] overflow-hidden divide-y divide-[var(--color-line)] text-[length:var(--text-body-sm)]">
              <div className="py-3 px-4 flex justify-between bg-[var(--color-surface)]">
                <span className="text-[var(--color-ink-muted)] font-medium">Ceding Company</span>
                <span className="text-[var(--color-ink)] font-semibold">
                  {log.cedant_name || log.cedant_code?.toUpperCase()}
                </span>
              </div>
              <div className="py-3 px-4 flex justify-between bg-[var(--color-surface-sunken)]/50">
                <span className="text-[var(--color-ink-muted)] font-medium">Target Dataset</span>
                <span className="font-mono text-[var(--color-brand)] font-semibold">
                  {log.target_table}
                </span>
              </div>
              <div className="py-3 px-4 flex justify-between bg-[var(--color-surface)]">
                <span className="text-[var(--color-ink-muted)] font-medium">Source File Name</span>
                <span className="font-mono text-[var(--color-ink)] truncate max-w-sm font-semibold">
                  {log.file_name || '-'}
                </span>
              </div>
              {fileId && fileId !== log.file_name && (
                <div className="py-3 px-4 flex justify-between bg-[var(--color-surface-sunken)]/50">
                  <span className="text-[var(--color-ink-muted)] font-medium">Reference File ID</span>
                  <span className="font-mono text-[var(--color-ink-muted)] text-xs">{fileId}</span>
                </div>
              )}
              <div className="py-3 px-4 flex justify-between bg-[var(--color-surface)]">
                <span className="text-[var(--color-ink-muted)] font-medium">Execution Timestamp</span>
                <span className="font-mono text-[var(--color-ink-muted)]">
                  {formatDate(log.executed_at)}
                </span>
              </div>
              <div className="py-3 px-4 flex justify-between bg-[var(--color-surface)]">
                <span className="text-[var(--color-ink-muted)] font-medium">File Size</span>
                <span className="font-mono text-[var(--color-ink-muted)]">
                  {log.file_size_bytes ? `${(log.file_size_bytes / 1024).toFixed(1)} KB` : '-'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TAB: FINANCIAL RECONCILIATION */}
        {activeTab === 'reconciliation' && (
          <div className="space-y-5">
            <div className="p-4 bg-[var(--color-surface-sunken)] border border-[var(--color-line)] rounded-[var(--radius-card)] flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-[length:var(--text-body-sm)] font-semibold text-[var(--color-ink)]">
                    Financial Reconciliation Control
                  </h4>
                  <Badge tone="valid">Exact Decimal</Badge>
                </div>
                <p className="text-[length:var(--text-caption)] text-[var(--color-ink-muted)] mt-1">
                  Exact nominal comparison before and after transformation with zero artificial rounding.
                </p>
              </div>

              {recon?.rows && (
                <div className="flex items-center gap-3 text-xs font-mono">
                  <div className="bg-[var(--color-surface)] border border-[var(--color-line)] px-3 py-1.5 rounded-[var(--radius-control)]">
                    <span className="text-[var(--color-ink-muted)] block text-[10px]">
                      Source Rows
                    </span>
                    <span className="font-bold text-[var(--color-ink)]">
                      {(recon.rows.source_raw || 0).toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="bg-[var(--color-surface)] border border-[var(--color-line)] px-3 py-1.5 rounded-[var(--radius-control)]">
                    <span className="text-[var(--color-ink-muted)] block text-[10px]">
                      Loaded Rows
                    </span>
                    <span className="font-bold text-[var(--color-brand)]">
                      {(recon.rows.loaded_valid || 0).toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="bg-[var(--color-surface)] border border-[var(--color-line)] px-3 py-1.5 rounded-[var(--radius-control)]">
                    <span className="text-[var(--color-ink-muted)] block text-[10px]">
                      Excluded Summary Rows
                    </span>
                    <span className="font-bold text-[var(--color-warning)]">
                      {(recon.rows.dropped_summary || 0).toLocaleString('en-US')}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <Table containerClassName="border border-[var(--color-line)] rounded-[var(--radius-card)]">
              <TableHeader>
                <TableRow>
                  <TableHead>Target Field</TableHead>
                  <TableHead>Source Column</TableHead>
                  <TableHead numeric>Source Total (IDR)</TableHead>
                  <TableHead numeric>Loaded Total (IDR)</TableHead>
                  <TableHead numeric>Variance (IDR)</TableHead>
                  <TableHead align="center">Integrity Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reconMetrics.map(([colName, m]) => {
                  const isBalanced =
                    m.status === 'BALANCED' || isZeroDecimal(m.difference_amount);
                  const droppedSummary = recon?.rows?.dropped_summary || 0;
                  return (
                    <TableRow key={colName}>
                      <TableCell className="font-mono text-[var(--color-brand)] font-semibold text-xs">
                        {colName}
                      </TableCell>
                      <TableCell className="text-[var(--color-ink)] text-xs font-medium">
                        {m.source_col}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs font-semibold text-[var(--color-ink)]">
                        IDR{' '}
                        {formatExactDecimal(m.source_raw_total, {
                          minDecimals: 2,
                          maxDecimals: 2,
                        })}
                      </TableCell>
                      <TableCell numeric className="font-mono text-xs font-bold text-[var(--color-ink)]">
                        IDR{' '}
                        {formatExactDecimal(m.loaded_valid_total, {
                          minDecimals: 2,
                          maxDecimals: 2,
                        })}
                      </TableCell>
                      <TableCell
                        numeric
                        className={`font-mono text-xs font-semibold ${
                          isBalanced ? 'text-[var(--color-valid)]' : 'text-[var(--color-warning)]'
                        }`}
                      >
                        IDR{' '}
                        {formatExactDecimal(m.difference_amount, {
                          minDecimals: 2,
                          maxDecimals: 2,
                        })}
                      </TableCell>
                      <TableCell align="center">
                        <Badge
                          tone={isBalanced ? 'valid' : 'warning'}
                          title={
                            isBalanced
                              ? 'Total nilai mentah dan nilai termuat cocok 100%'
                              : `Selisih berasal dari ${droppedSummary} baris ringkasan/subtotal Excel yang tidak dimuat agar tidak terjadi double-counting`
                          }
                        >
                          {isBalanced ? '100% Balanced' : 'Summary Excluded'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {/* TAB 2: COLUMN MAPPING */}
        {activeTab === 'mapping' && (
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h4 className="text-[length:var(--text-body-sm)] font-semibold text-[var(--color-ink)]">
                  IPR Standard Columns ({iprEntries.length} Mapped)
                </h4>
                {(iprEntries.length > 0 || nonIprEntries.length > 0) && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleExportMappingCsv}
                    icon={Download}
                    title="Export mapping configuration as CSV"
                  >
                    Export Mapping CSV
                  </Button>
                )}
              </div>
              {iprEntries.length === 0 ? (
                <p className="text-[length:var(--text-body-sm)] text-[var(--color-ink-muted)] bg-[var(--color-surface-sunken)] p-4 rounded-[var(--radius-control)] border border-[var(--color-line)]">
                  No IPR column mappings recorded for this execution.
                </p>
              ) : (
                <Table containerClassName="border border-[var(--color-line)] rounded-[var(--radius-card)]">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12 text-center">#</TableHead>
                      <TableHead>Source Column</TableHead>
                      <TableHead>IPR Standard Field</TableHead>
                      <TableHead>Target Field</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {iprEntries.map(([dbField, sourceCol], idx) => {
                      const iprField = getIprField(dbField);
                      return (
                        <TableRow key={idx}>
                          <TableCell className="text-center font-mono text-[var(--color-ink-muted)] text-[length:var(--text-caption)]">
                            {idx + 1}
                          </TableCell>
                          <TableCell className="font-mono font-medium text-[var(--color-ink)]">
                            {sourceCol}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5 font-semibold text-[var(--color-brand)]">
                              <span>{iprField?.iprLabel || dbField}</span>
                              <Badge
                                tone={
                                  iprField && iprField.verified !== false
                                    ? 'brand'
                                    : 'neutral'
                                }
                              >
                                {iprField?.verified === false
                                  ? 'Unverified'
                                  : iprField
                                  ? 'IPR'
                                  : 'Custom'}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">
                            {dbField}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </div>

            {nonIprEntries.length > 0 && (
              <div>
                <h4 className="text-[length:var(--text-body-sm)] font-semibold text-[var(--color-ink)] mb-2.5">
                  Non-IPR Extra Columns ({nonIprEntries.length} Columns)
                </h4>
                <Table containerClassName="border border-[var(--color-line)] rounded-[var(--radius-card)]">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12 text-center">#</TableHead>
                      <TableHead>Source Column</TableHead>
                      <TableHead>Classification</TableHead>
                      <TableHead>Target Field</TableHead>
                      <TableHead>Data Type</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {nonIprEntries.map(([sourceCol, cfg], idx) => (
                      <TableRow key={idx}>
                        <TableCell className="text-center font-mono text-[var(--color-ink-muted)] text-[length:var(--text-caption)]">
                          {idx + 1}
                        </TableCell>
                        <TableCell className="font-mono font-medium text-[var(--color-ink)]">
                          {sourceCol}
                        </TableCell>
                        <TableCell>
                          <Badge tone="neutral">Non-IPR Custom</Badge>
                        </TableCell>
                        <TableCell className="font-mono text-[var(--color-ink-muted)] font-semibold">
                          {cfg?.dbField || cfg}
                        </TableCell>
                        <TableCell className="font-mono text-[length:var(--text-caption)] text-[var(--color-ink-muted)]">
                          {cfg?.sqlType || 'TEXT'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: DIAGNOSTIC LOGS */}
        {activeTab === 'logs' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[length:var(--text-body-sm)] font-semibold text-[var(--color-ink)]">
                Pipeline Diagnostic Output
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCopyLog}
                icon={copiedLog ? Check : Copy}
              >
                {copiedLog ? 'Copied' : 'Copy Log'}
              </Button>
            </div>

            <div className="rounded-[var(--radius-card)] overflow-hidden border border-slate-800 bg-[#0A0D14] shadow-xl font-mono">
              <div className="bg-[#121722] px-4 py-2 border-b border-slate-800 flex items-center justify-between select-none">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500/80 inline-block" />
                  <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80 inline-block" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
                </div>
                <span className="text-xs text-slate-400 font-medium tracking-wide">
                  job-{log.id}.log
                </span>
                <span className="text-[10px] text-slate-500 font-mono">UTF-8</span>
              </div>

              <div className="p-4 text-xs leading-relaxed max-h-96 overflow-y-auto text-slate-200 select-text">
                {log.technical_log ? (
                  <pre className="whitespace-pre-wrap font-mono text-slate-300">
                    {log.technical_log}
                  </pre>
                ) : (
                  <pre className="whitespace-pre-wrap font-mono text-slate-400">
                    {`[INFO] Execution ID #${log.id}\n[INFO] Company: ${log.cedant_name || log.cedant_code}\n[INFO] Target Dataset: ${log.target_table}\n[INFO] Rows Loaded: ${log.rows_inserted}\n[INFO] Duration: ${log.duration_ms || '-'} ms\n[STATUS] Finished with status: ${log.status.toUpperCase()}`}
                  </pre>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
