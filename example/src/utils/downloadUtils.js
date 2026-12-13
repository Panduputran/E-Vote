/**
 * Shared client-side download, CSV/HTML escaping, and blob error decoding utilities.
 */

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeDownloadFilename(name, fallback = 'download') {
  const raw = String(name || '').trim();
  if (!raw) return fallback;
  const withoutControl = Array.from(raw, (ch) => (ch.charCodeAt(0) < 32 ? '_' : ch)).join('');
  return withoutControl.replace(/[<>:"/\\|?*]+/g, '_');
}

export function parseContentDispositionFilename(disposition, fallback = '') {
  if (!disposition || typeof disposition !== 'string') return fallback;

  const utf8Match = disposition.match(/filename\*=UTF-8''([^;\r\n]+)/i);
  if (utf8Match && utf8Match[1]) {
    try {
      return sanitizeDownloadFilename(decodeURIComponent(utf8Match[1].trim()), fallback);
    } catch {
      return sanitizeDownloadFilename(utf8Match[1].trim(), fallback);
    }
  }

  const plainMatch = disposition.match(/filename="?([^";\r\n]+)"?/i);
  if (plainMatch && plainMatch[1]) {
    return sanitizeDownloadFilename(plainMatch[1].trim(), fallback);
  }

  return fallback;
}

export function triggerBlobDownload(blobOrContent, filename, mimeType = 'application/octet-stream') {
  const blob =
    blobOrContent instanceof Blob
      ? blobOrContent
      : new Blob([blobOrContent], { type: mimeType });

  const safeName = sanitizeDownloadFilename(filename, 'export.bin');
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', safeName);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Defer revocation slightly so slower browsers finish initiating the stream download.
  setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 1000);
}

export function escapeCsvCell(value, delimiter = ',') {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (
    str.includes(delimiter) ||
    str.includes('"') ||
    str.includes('\n') ||
    str.includes('\r')
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(
  headers = [],
  rows = [],
  { delimiter = ',', includeSepDirective = false, includeBom = true } = {}
) {
  const headerLine = headers.map((h) => escapeCsvCell(h, delimiter)).join(delimiter);
  const bodyLines = rows.map((row) =>
    row.map((cell) => escapeCsvCell(cell, delimiter)).join(delimiter)
  );
  const lines = includeSepDirective
    ? [`sep=${delimiter}`, headerLine, ...bodyLines]
    : [headerLine, ...bodyLines];
  const joined = lines.join('\r\n');
  return includeBom ? `\uFEFF${joined}` : joined;
}

export async function extractBlobErrorMessage(
  err,
  fallback = 'Failed to download file. Please try again.'
) {
  if (!err) return fallback;
  const data = err?.response?.data;

  if (data instanceof Blob) {
    try {
      const text = await data.text();
      if (text) {
        try {
          const parsed = JSON.parse(text);
          if (typeof parsed?.detail === 'string' && parsed.detail.trim()) {
            return parsed.detail.trim();
          }
          if (typeof parsed?.message === 'string' && parsed.message.trim()) {
            return parsed.message.trim();
          }
        } catch {
          if (text.trim().length > 0 && text.trim().length < 300) {
            return text.trim();
          }
        }
      }
    } catch {
      // Ignore blob read error and fall back below
    }
  }

  if (typeof data?.detail === 'string' && data.detail.trim()) {
    return data.detail.trim();
  }
  if (typeof err?.message === 'string' && err.message.trim()) {
    return err.message.trim();
  }
  return fallback;
}
