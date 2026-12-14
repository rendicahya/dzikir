export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

/** Opens the system share sheet, or copies the text and link when the browser has none. */
export async function share(data: { title: string; text: string; url: string }): Promise<ShareResult> {
  if (navigator.share) {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'cancelled';
      // Fall through to the clipboard, e.g. when sharing is blocked by policy.
    }
  }
  try {
    await navigator.clipboard.writeText(`${data.text}\n\n${data.url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}
