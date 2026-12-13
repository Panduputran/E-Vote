import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 max-w-3xl mx-auto bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-[var(--shadow-raised)] mt-12 space-y-4 font-sans text-[length:var(--text-body-sm)]">
          <div className="flex items-center gap-2.5 text-[var(--color-danger)] font-bold text-sm">
            <span className="w-8 h-8 rounded-lg bg-[var(--color-danger-soft)] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </span>
            <span>Interface Component Error</span>
          </div>
          <p className="text-[var(--color-ink)] font-mono font-semibold bg-[var(--color-danger-soft)]/50 p-3 rounded-[var(--radius-control)] border border-[var(--color-danger)]/20 text-xs">
            {this.state.error?.toString()}
          </p>
          {this.state.errorInfo?.componentStack && (
            <pre className="bg-[var(--color-surface-sunken)] text-[var(--color-ink-body)] p-4 rounded-[var(--radius-control)] overflow-x-auto text-[length:var(--text-caption)] font-mono leading-relaxed border border-[var(--color-line)]">
              {this.state.errorInfo.componentStack}
            </pre>
          )}
          <button
            type="button"
            onClick={() => {
              sessionStorage.clear();
              window.location.reload();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white rounded-[var(--radius-control)] text-xs font-semibold cursor-pointer transition-colors shadow-2xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear Session &amp; Reload</span>
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
