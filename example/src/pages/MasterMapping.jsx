import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, BookOpen, ShieldAlert } from 'lucide-react';
import { Button } from '../components/ui';

export default function MasterMapping() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto w-full max-w-[1040px] px-6 py-12 space-y-6 saas-page-enter">
      <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-card)] p-8 sm:p-14 shadow-[var(--shadow-card)] text-center relative overflow-hidden flex flex-col items-center justify-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[var(--color-warning-soft)] text-[var(--color-warning)] border border-[var(--color-warning)]/25 mb-5">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Module Not Configured</span>
        </div>

        <div className="w-16 h-16 rounded-2xl bg-[var(--color-warning-soft)] border border-[var(--color-warning)]/25 flex items-center justify-center text-[var(--color-warning)] mb-5">
          <AlertTriangle className="w-8 h-8" />
        </div>

        <h1 className="text-2xl font-bold text-[var(--color-ink)] mb-2.5 tracking-tight">
          Master Mapping Unavailable
        </h1>

        <p className="text-[length:var(--text-body)] text-[var(--color-ink-muted)] max-w-lg mx-auto leading-relaxed mb-8">
          Standalone master data mapping is not enabled in this workspace. All bordereau column mappings are standardized directly through the <strong>IPR Dictionary</strong> and saved presets in the Upload Wizard.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            variant="secondary"
            icon={ArrowLeft}
            onClick={() => navigate('/analytics')}
          >
            Back to Overview
          </Button>

          <Button
            variant="primary"
            icon={BookOpen}
            onClick={() => navigate('/form-ipr')}
          >
            Open IPR Dictionary
          </Button>
        </div>
      </div>
    </div>
  );
}
