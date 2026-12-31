/**
 * Validates that an external URL uses an explicit http: or https: protocol.
 * Prevents javascript:, data:, vbscript:, or malformed URI injection.
 */
export function safeExternalUrl(url: string | null | undefined): string | undefined {
  if (!url || typeof url !== "string") return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}
