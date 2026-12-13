import { useState, useRef, useEffect } from 'react';
import { 
  ExternalLink, 
  RefreshCw, 
  Maximize2, 
  Minimize2,
  AlertTriangle
} from 'lucide-react';
import { WorkspaceIframeSkeleton } from '../components/ui';

const SAS_DASHBOARD_URL = import.meta.env.VITE_SAS_DASHBOARD_URL || '';

export default function SasDashboard() {
  const [iframeKey, setIframeKey] = useState(1);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef(null);

  // Synchronize fullscreen status if user exits via ESC key
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const handleRefresh = () => {
    setIframeKey(k => k + 1);
    setIframeLoaded(false);
  };

  const handleToggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div 
      className={`relative w-full flex-1 flex flex-col font-sans text-[var(--color-ink)] bg-[var(--color-canvas)] overflow-hidden ${
        isFullscreen ? 'h-screen w-screen' : 'h-[calc(100dvh-72px)] min-h-[calc(100dvh-72px)]'
      }`} 
      ref={containerRef}
    >
      {/* Floating Discrete Utility Controls (Refresh, New Tab, Fullscreen) */}
      {SAS_DASHBOARD_URL && (
        <div className="absolute top-3 right-4 z-20 flex items-center gap-1 p-1 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg shadow-sm transition-opacity opacity-50 hover:opacity-100">
          <button
            type="button"
            onClick={handleRefresh}
            title="Reload SAS Dashboard"
            className="p-1.5 rounded-md text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${!iframeLoaded ? 'animate-spin text-[var(--color-brand)]' : ''}`} />
          </button>

          <a
            href={SAS_DASHBOARD_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="Open SAS Dashboard in New Tab"
            className="p-1.5 rounded-md text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Mode'}
            className="p-1.5 rounded-md text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}

      {/* Embed Container: Full-height viewport directly rendering SAS */}
      <div className="relative w-full h-full flex-1 min-h-0 flex flex-col bg-[var(--color-surface)]">
        {!SAS_DASHBOARD_URL ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[var(--color-surface-sunken)]">
            <div className="w-12 h-12 rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning)] flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-[var(--color-ink)] mb-1">
              Analytics Workspace Not Configured
            </h3>
            <p className="text-xs text-[var(--color-ink-muted)] max-w-md">
              The embedded Visual Analytics workspace URL has not been configured for this environment. Please contact your system administrator.
            </p>
          </div>
        ) : (
          <>
            {/* Structured Analytics Workspace Skeleton while loading */}
            {!iframeLoaded && (
              <WorkspaceIframeSkeleton message="Connecting to SAS Visual Analytics..." />
            )}

            {/* SAS Iframe */}
            <iframe
              key={iframeKey}
              src={SAS_DASHBOARD_URL}
              title="SAS Visual Analytics Dashboard"
              onLoad={() => setIframeLoaded(true)}
              allow="fullscreen"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full flex-1 min-h-0 border-0 bg-[var(--color-surface)]"
            />
          </>
        )}
      </div>
    </div>
  );
}
