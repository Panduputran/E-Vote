import { useTheme } from '../../context/ThemeContext';
import indoreLogo from '../../assets/indore.png';
import indoreLogoWhite from '../../assets/indore-white.png';

/**
 * Clean Brand Loader with Indonesia Re logo and animated loading bar.
 * Designed without box containers or awkward outer borders for a sleek brand identity.
 */
export default function IndoreLoader({
  message = 'Memuat...',
  fullScreen = false,
  compact = false,
  className = '',
}) {
  const { isDark } = useTheme?.() || { isDark: false };

  return (
    <div
      className={`flex flex-col items-center justify-center font-sans select-none ${
        fullScreen ? 'min-h-screen min-h-[100dvh] bg-[var(--color-canvas)]' : 'min-h-[42vh] py-10'
      } ${className}`}
    >
      {!compact && (
        <img
          src={isDark ? indoreLogoWhite : indoreLogo}
          alt="Indonesia Re"
          className="mb-4 h-8 w-auto object-contain"
        />
      )}

      <div className="relative h-[3px] w-36 overflow-hidden rounded-full bg-[var(--color-line)]">
        <div className="bordero-progress-sweep bg-[var(--color-brand)]" />
      </div>

      {message && (
        <span className="mt-3 text-xs font-medium text-[var(--color-ink-muted)]">
          {message}
        </span>
      )}
    </div>
  );
}
