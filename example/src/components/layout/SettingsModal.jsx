import { useState } from 'react';
import {
  Settings,
  X,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  Moon,
  Sun,
  Info,
  Check,
  Archive,
  Calendar,
  CalendarDays,
} from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { useTheme } from '../../context/ThemeContext';
import { Button } from '../ui';

export default function SettingsModal({ isOpen, onClose }) {
  const {
    replaceExistingPeriod,
    setReplaceExistingPeriod,
    defaultPeriodFormat,
    setDefaultPeriodFormat,
    enableAdaptiveKnowledge,
    setEnableAdaptiveKnowledge,
    settings,
    updateSetting,
    resetSettings,
  } = useSettings();
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState('etl'); // 'etl' | 'general'
  const activePeriodFormat = String(defaultPeriodFormat || settings?.defaultPeriodFormat || 'quarterly').toLowerCase();

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      aria-hidden={!isOpen}
      className={`fixed sm:absolute right-3 sm:right-0 top-[62px] sm:top-[calc(100%+10px)] w-[calc(100vw-1.5rem)] sm:w-[400px] z-50 origin-top-right transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] font-sans ${
        isOpen
          ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 scale-95 -translate-y-1.5 pointer-events-none'
      }`}
      role="dialog"
      aria-modal="false"
      aria-labelledby="settings-modal-title"
    >
      {/* Top-Right Pointer Caret Anchored Directly Under the Settings Icon */}
      <div
        className="hidden sm:block absolute -top-1.5 right-3 w-3 h-3 rotate-45 bg-[var(--color-surface)] border-l border-t border-[var(--color-line)] z-20"
        aria-hidden="true"
      />

      {/* Dropdown Surface Container */}
      <div className="relative z-10 max-h-[min(540px,calc(100dvh-82px))] bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-[var(--shadow-overlay)] flex flex-col overflow-hidden">
        {/* Proportional Header Bar (Matches MainLayout Header Rhythm) */}
        <div className="h-12 px-3.5 border-b border-[var(--color-line)] bg-[var(--color-surface)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Settings className="w-4 h-4 text-[var(--color-brand)] shrink-0" />
            <h2
              id="settings-modal-title"
              className="text-[13px] font-semibold text-[var(--color-ink)] tracking-tight truncate"
            >
              Workspace Settings
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="h-7 p-[2px] rounded-[7px] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] inline-flex items-center gap-[2px] shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('etl')}
                className={`h-full px-2.5 rounded-[5px] text-[11px] font-semibold transition-all inline-flex items-center justify-center gap-1 cursor-pointer leading-none ${
                  activeTab === 'etl'
                    ? 'bg-[var(--color-brand)] text-white shadow-2xs'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                <Archive className="w-3 h-3" />
                <span>Import Mode</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('general')}
                className={`h-full px-2.5 rounded-[5px] text-[11px] font-semibold transition-all inline-flex items-center justify-center gap-1 cursor-pointer leading-none ${
                  activeTab === 'general'
                    ? 'bg-[var(--color-brand)] text-white shadow-2xs'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>Display</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="w-7 h-7 flex items-center justify-center rounded-[7px] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs text-[var(--color-ink)] min-h-0 sidebar-scroll">
          {activeTab === 'etl' && (
            <div className="space-y-4">
              {/* Default Period Format Section */}
              <div className="space-y-2">
                <div>
                  <span className="font-semibold text-xs text-[var(--color-ink)] block">
                    Default Period Format
                  </span>
                  <p className="text-[11px] text-[var(--color-ink-muted)] mt-0.5 leading-relaxed">
                    Set the default reporting period cadence applied to newly queued bordereau files.
                  </p>
                </div>

                <div
                  className="grid grid-cols-2 gap-2"
                  role="radiogroup"
                  aria-label="Default Period Format"
                >
                  {/* Option 1: Quarterly */}
                  <div
                    role="radio"
                    tabIndex={0}
                    aria-checked={activePeriodFormat === 'quarterly'}
                    aria-label="Quarterly Format"
                    onClick={() => setDefaultPeriodFormat('quarterly')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setDefaultPeriodFormat('quarterly');
                      }
                    }}
                    className={`p-2.5 rounded-[var(--radius-control)] border transition-all cursor-pointer space-y-1 relative focus:outline-hidden focus:ring-2 focus:ring-[var(--color-brand)] ${
                      activePeriodFormat === 'quarterly'
                        ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)]/35'
                        : 'border-[var(--color-line)] bg-[var(--color-surface-sunken)]/40 hover:border-[var(--color-line-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div
                          className={`w-5 h-5 rounded flex items-center justify-center shrink-0 ${
                            activePeriodFormat === 'quarterly'
                              ? 'bg-[var(--color-brand)] text-white'
                              : 'bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink-muted)]'
                          }`}
                        >
                          <Calendar className="w-3 h-3" />
                        </div>
                        <span className="font-semibold text-xs text-[var(--color-ink)] truncate">
                          Quarterly
                        </span>
                      </div>
                      {activePeriodFormat === 'quarterly' && (
                        <span className="w-3.5 h-3.5 rounded-full bg-[var(--color-brand)] text-white flex items-center justify-center shrink-0">
                          <Check className="w-2 h-2 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-[var(--color-ink-muted)] leading-tight">
                      Q1 - Q4 standard cycle
                    </p>
                  </div>

                  {/* Option 2: Monthly */}
                  <div
                    role="radio"
                    tabIndex={0}
                    aria-checked={activePeriodFormat === 'monthly'}
                    aria-label="Monthly Format"
                    onClick={() => setDefaultPeriodFormat('monthly')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setDefaultPeriodFormat('monthly');
                      }
                    }}
                    className={`p-2.5 rounded-[var(--radius-control)] border transition-all cursor-pointer space-y-1 relative focus:outline-hidden focus:ring-2 focus:ring-[var(--color-brand)] ${
                      activePeriodFormat === 'monthly'
                        ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)]/35'
                        : 'border-[var(--color-line)] bg-[var(--color-surface-sunken)]/40 hover:border-[var(--color-line-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div
                          className={`w-5 h-5 rounded flex items-center justify-center shrink-0 ${
                            activePeriodFormat === 'monthly'
                              ? 'bg-[var(--color-brand)] text-white'
                              : 'bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink-muted)]'
                          }`}
                        >
                          <CalendarDays className="w-3 h-3" />
                        </div>
                        <span className="font-semibold text-xs text-[var(--color-ink)] truncate">
                          Monthly
                        </span>
                      </div>
                      {activePeriodFormat === 'monthly' && (
                        <span className="w-3.5 h-3.5 rounded-full bg-[var(--color-brand)] text-white flex items-center justify-center shrink-0">
                          <Check className="w-2 h-2 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-[var(--color-ink-muted)] leading-tight">
                      Jan - Dec monthly cycle
                    </p>
                  </div>
                </div>
              </div>

              {/* Existing Period Handling Section */}
              <div className="border-t border-[var(--color-line)] pt-3 space-y-2">
                <div>
                  <span className="font-semibold text-xs text-[var(--color-ink)] block">
                    Existing Period Handling
                  </span>
                  <p className="text-[11px] text-[var(--color-ink-muted)] mt-0.5 leading-relaxed">
                    Choose how newly uploaded bordereau files are handled when records already exist
                    for the same reporting period.
                  </p>
                </div>

                <div
                  className="space-y-2"
                  role="radiogroup"
                  aria-label="Existing Period Handling"
                >
                {/* Option 1: Overwrite Data */}
                <div
                  role="radio"
                  tabIndex={0}
                  aria-checked={replaceExistingPeriod}
                  aria-label="Overwrite Period"
                  onClick={() => setReplaceExistingPeriod(true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setReplaceExistingPeriod(true);
                    }
                  }}
                  className={`p-3 rounded-[var(--radius-control)] border transition-all cursor-pointer space-y-1.5 relative focus:outline-hidden focus:ring-2 focus:ring-[var(--color-brand)] ${
                    replaceExistingPeriod
                      ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)]/30'
                      : 'border-[var(--color-line)] bg-[var(--color-surface-sunken)]/40 hover:border-[var(--color-line-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-6 h-6 rounded flex items-center justify-center ${
                          replaceExistingPeriod
                            ? 'bg-[var(--color-brand)] text-white'
                            : 'bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink-muted)]'
                        }`}
                      >
                        <RotateCcw className="w-3 h-3" />
                      </div>
                      <span className="font-semibold text-xs text-[var(--color-ink)]">
                        Overwrite Period
                      </span>
                    </div>
                    {replaceExistingPeriod && (
                      <span className="w-4 h-4 rounded-full bg-[var(--color-brand)] text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--color-ink-muted)] leading-relaxed">
                    Replaces existing records for the selected period while automatically archiving
                    a snapshot to Version History.
                  </p>
                </div>

                {/* Option 2: Append Data */}
                <div
                  role="radio"
                  tabIndex={0}
                  aria-checked={!replaceExistingPeriod}
                  aria-label="Append Records"
                  onClick={() => setReplaceExistingPeriod(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setReplaceExistingPeriod(false);
                    }
                  }}
                  className={`p-3 rounded-[var(--radius-control)] border transition-all cursor-pointer space-y-1.5 relative focus:outline-hidden focus:ring-2 focus:ring-[var(--color-valid)] ${
                    !replaceExistingPeriod
                      ? 'border-[var(--color-valid)] bg-[var(--color-valid-soft)]/45'
                      : 'border-[var(--color-line)] bg-[var(--color-surface-sunken)]/40 hover:border-[var(--color-line-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-6 h-6 rounded flex items-center justify-center ${
                          !replaceExistingPeriod
                            ? 'bg-[var(--color-valid)] text-white'
                            : 'bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink-muted)]'
                        }`}
                      >
                        <Layers className="w-3 h-3" />
                      </div>
                      <span className="font-semibold text-xs text-[var(--color-ink)]">
                        Append Records
                      </span>
                    </div>
                    {!replaceExistingPeriod && (
                      <span className="w-4 h-4 rounded-full bg-[var(--color-valid)] text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--color-ink-muted)] leading-relaxed">
                    Adds incoming records to the existing period without removing previously
                    submitted rows.
                  </p>
                </div>
              </div>

                <div className="p-3 bg-[var(--color-surface-sunken)]/60 border border-[var(--color-line)] rounded-[var(--radius-control)] space-y-1">
                  <span className="font-semibold text-[11px] text-[var(--color-ink)] flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                    Usage Tip
                  </span>
                  <p className="text-[11px] text-[var(--color-ink-muted)] leading-relaxed">
                    Use <strong>Append Records</strong> when a cedant submits a single reporting
                    period across multiple files so later uploads preserve earlier records.
                  </p>
                </div>
              </div>

              {/* Adaptive Knowledge Auto-Mapping Control (Same Cedant Only) */}
              <div className="border-t border-[var(--color-line)] pt-3 space-y-2.5">
                <div>
                  <span className="font-semibold text-xs text-[var(--color-ink)] block">
                    Adaptive Mapping Knowledge
                  </span>
                  <p className="text-[11px] text-[var(--color-ink-muted)] mt-0.5 leading-relaxed">
                    Control whether historical mappings from the same cedant automatically fill unmapped IPR fields.
                  </p>
                </div>

                <div className="p-3 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface-sunken)]/40 flex items-center justify-between gap-3">
                  <div className="space-y-0.5 pr-2">
                    <span className="font-semibold text-xs text-[var(--color-ink)] block">
                      Auto-Apply Adaptive Knowledge
                    </span>
                    <p className="text-[11px] text-[var(--color-ink-muted)] leading-relaxed">
                      Only uses verified mapping history from the same cedant (never applies other cedants&apos; mappings).
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={Boolean(enableAdaptiveKnowledge)}
                      onChange={(e) => setEnableAdaptiveKnowledge(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-[var(--color-line-strong)] peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[var(--color-brand)]" />
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'general' && (
            <div className="space-y-3">
              <div className="p-3 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface-sunken)]/40 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="font-semibold text-xs text-[var(--color-ink)] block">
                    Appearance
                  </span>
                  <p className="text-[11px] text-[var(--color-ink-muted)]">
                    Switch between light and dark workspace themes
                  </p>
                </div>

                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] text-xs font-semibold text-[var(--color-ink)] hover:border-[var(--color-brand)] transition-colors cursor-pointer shrink-0"
                >
                  {theme === 'dark' ? (
                    <>
                      <Moon className="w-3.5 h-3.5 text-blue-400" />
                      <span>Dark</span>
                    </>
                  ) : (
                    <>
                      <Sun className="w-3.5 h-3.5 text-amber-500" />
                      <span>Light</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-3 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface-sunken)]/40 flex items-center justify-between gap-3">
                <div className="space-y-0.5 pr-2">
                  <span className="font-semibold text-xs text-[var(--color-ink)] block">
                    Auto-Dismiss Completed Tasks
                  </span>
                  <p className="text-[11px] text-[var(--color-ink-muted)]">
                    Automatically hide background task cards once processing succeeds
                  </p>
                </div>

                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.autoDismissCompletedJobs)}
                    onChange={(e) => updateSetting('autoDismissCompletedJobs', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-[var(--color-line-strong)] peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[var(--color-brand)]" />
                </label>
              </div>

              <div className="p-3 bg-[var(--color-surface-sunken)]/50 border border-[var(--color-line)] rounded-[var(--radius-control)] space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[var(--color-ink-muted)]">
                  <span>Platform Release</span>
                  <span className="font-mono font-semibold text-[var(--color-ink)]">
                    v1.0.0 Enterprise
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--color-ink-muted)]">
                  <span>Environment</span>
                  <span className="font-semibold text-[var(--color-ink)]">
                    Treaty Reinsurance Production
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-3.5 py-2.5 border-t border-[var(--color-line)] bg-[var(--color-surface-sunken)]/40 shrink-0">
          <button
            type="button"
            onClick={resetSettings}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default</span>
          </button>

          <Button variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
