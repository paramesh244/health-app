/** Small formatting helpers for staff pages (dates in the browser's zone; the API sends ISO strings). */

/** Today as yyyy-mm-dd in the browser's zone (staff work in India; slots are Asia/Kolkata). */
export function today(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function fileSize(bytes?: number | null): string {
  if (!bytes) return '';
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Lines of a textarea → trimmed, non-empty strings. */
export function lines(text: string | null | undefined): string[] {
  return (text ?? '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}

/** "a, b, c" (or one per line) → trimmed, non-empty strings. */
export function csv(text: string | null | undefined): string[] {
  return (text ?? '').split(/\r?\n|,/).map((s) => s.trim()).filter(Boolean);
}

/** Opens a downloaded blob (PDF) in a new tab; the tab is opened first so pop-up blockers allow it. */
export function openBlob(load: Promise<Blob>, onError: (e: unknown) => void): void {
  const tab = window.open('', '_blank');
  load.then(
    (blob) => {
      const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      if (tab) tab.location.href = url;
      else window.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
    (e) => {
      tab?.close();
      onError(e);
    },
  );
}
