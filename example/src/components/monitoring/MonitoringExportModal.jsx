import { useState } from 'react';
import { Download, FileSpreadsheet, FileText, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Modal, Button } from '../ui';

export default function MonitoringExportModal({
  isOpen,
  onClose,
  title = 'Export Laporan',
  activeFilterChips = [],
  estimatedRows = 0,
  fileBaseName = 'Report',
  activeTabLabel = 'Tab Aktif',
  allowCombinedSheets = false,
  onExport,
}) {
  const [format, setFormat] = useState('xlsx'); // 'xlsx' | 'csv'
  const [exportScope, setExportScope] = useState('active'); // 'active' | 'both'
  const [downloading, setDownloading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const isCombined = allowCombinedSheets && exportScope === 'both';
  const effectiveFormat = isCombined ? 'xlsx' : format;
  const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const previewFilename = isCombined
    ? `SOA_Gabungan_Cedant_Treaty_filtered_${dateTag}.xlsx`
    : `${fileBaseName}_${dateTag}.${effectiveFormat}`;

  const handleConfirmDownload = async () => {
    setDownloading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await onExport(effectiveFormat, isCombined ? 'both' : 'active');
      setSuccessMsg(`File ${previewFilename} berhasil diunduh.`);
      setTimeout(() => {
        setSuccessMsg('');
        onClose && onClose();
      }, 900);
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal mengekspor data. Silakan coba lagi.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <Download className="w-4 h-4 text-[var(--color-brand)]" />
          <span>{title}</span>
        </div>
      }
      description="Data yang diexport mengikuti seluruh filter yang sedang aktif saat ini."
      maxWidth="max-w-lg"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={downloading}>
            Batal
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={Download}
            loading={downloading}
            onClick={handleConfirmDownload}
          >
            Download ({effectiveFormat.toUpperCase()})
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-2.5 rounded-lg bg-[var(--color-danger-soft)] border border-[var(--color-danger)]/30 text-[var(--color-danger)] flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="p-2.5 rounded-lg bg-[var(--color-valid-soft)] border border-[var(--color-valid)]/30 text-[var(--color-valid)] flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Active Filter Summary */}
        <div className="p-3 rounded-lg bg-[var(--color-surface-sunken)] border border-[var(--color-line)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[var(--color-ink)]">Filter Aktif</span>
            <span className="font-mono font-semibold text-[var(--color-brand)]">
              {Number(estimatedRows || 0).toLocaleString('id-ID')} baris
            </span>
          </div>
          {activeFilterChips.length === 0 ? (
            <p className="text-[11px] text-[var(--color-ink-muted)] italic">
              Tidak ada filter khusus — seluruh data aktif akan diexport.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {activeFilterChips.map((chip) => (
                <span
                  key={chip.key}
                  className="px-2 py-0.5 rounded-full bg-[var(--color-brand-soft)] border border-[var(--color-brand-line)] text-[var(--color-brand)] text-[11px] font-semibold"
                >
                  {chip.label}: {chip.value}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Export Scope Picker (Optional 2-Sheet Combined) */}
        {allowCombinedSheets && (
          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--color-ink)] block">Cakupan Data Export</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setExportScope('active')}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  exportScope === 'active'
                    ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)] text-[var(--color-brand)]'
                    : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink-muted)] hover:border-[var(--color-line-strong)]'
                }`}
              >
                <span className="font-semibold block text-xs">Tab Aktif ({activeTabLabel})</span>
                <span className="text-[11px] opacity-80 block mt-0.5">Export sesuai tampilan tab saat ini</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportScope('both');
                  setFormat('xlsx');
                }}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  exportScope === 'both'
                    ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)] text-[var(--color-brand)]'
                    : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink-muted)] hover:border-[var(--color-line-strong)]'
                }`}
              >
                <span className="font-semibold block text-xs">Gabungan: Cedant + Treaty (2 Sheet)</span>
                <span className="text-[11px] opacity-80 block mt-0.5">Sheet 1: Cedant · Sheet 2: Detail Treaty</span>
              </button>
            </div>
          </div>
        )}

        {/* Format Picker */}
        <div className="space-y-1.5">
          <label className="font-semibold text-[var(--color-ink)] block">Pilih Format File</label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setFormat('xlsx')}
              className={`p-3 rounded-lg border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                effectiveFormat === 'xlsx'
                  ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)] text-[var(--color-brand)]'
                  : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink-muted)] hover:border-[var(--color-line-strong)]'
              }`}
            >
              <FileSpreadsheet className="w-5 h-5 shrink-0" />
              <div>
                <span className="font-semibold block text-xs">Excel (.xlsx)</span>
                <span className="text-[11px] opacity-80 block">Terformat &amp; siap rekonsiliasi</span>
              </div>
            </button>
            <button
              type="button"
              disabled={isCombined}
              onClick={() => setFormat('csv')}
              className={`p-3 rounded-lg border text-left flex items-center gap-2.5 transition-colors ${
                isCombined
                  ? 'opacity-45 cursor-not-allowed bg-[var(--color-surface-sunken)] border-[var(--color-line)] text-[var(--color-ink-muted)]'
                  : effectiveFormat === 'csv'
                  ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)] text-[var(--color-brand)] cursor-pointer'
                  : 'bg-[var(--color-surface)] border-[var(--color-line)] text-[var(--color-ink-muted)] hover:border-[var(--color-line-strong)] cursor-pointer'
              }`}
              title={isCombined ? 'Ekspor gabungan 2 sheet hanya tersedia dalam format Excel (.xlsx)' : undefined}
            >
              <FileText className="w-5 h-5 shrink-0" />
              <div>
                <span className="font-semibold block text-xs">CSV (.csv)</span>
                <span className="text-[11px] opacity-80 block">
                  {isCombined ? 'Hanya .xlsx untuk 2 sheet' : 'Ringan untuk olah data besar'}
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Filename Preview */}
        <div className="p-2.5 rounded-lg bg-[var(--color-surface-sunken)] border border-dashed border-[var(--color-line)] flex items-center justify-between gap-2">
          <span className="text-[11px] text-[var(--color-ink-muted)]">Nama File Output:</span>
          <span className="font-mono text-[11px] font-semibold text-[var(--color-ink)] truncate">
            {previewFilename}
          </span>
        </div>
      </div>
    </Modal>
  );
}
