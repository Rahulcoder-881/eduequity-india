const TAG_RE = /<[^>]*>/g;
const CONTROL_MULTILINE_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;
const CONTROL_ALL_RE = /[\x00-\x1F\x7F]/g;
const MULTI_SPACE_RE = /\s+/g;

export function sanitizeText(value: string): string {
  return value
    .replaceAll("\r\n", "\n")
    .replaceAll("\r", "\n")
    .replace(TAG_RE, "")
    .replace(CONTROL_MULTILINE_RE, "")
    .trim();
}

export function sanitizeSingleLineText(value: string): string {
  return value
    .replace(TAG_RE, "")
    .replace(CONTROL_ALL_RE, " ")
    .replace(MULTI_SPACE_RE, " ")
    .trim();
}

export function sanitizeEmail(value: string): string {
  return value.replace(CONTROL_ALL_RE, "").trim().toLowerCase();
}

export function sanitizeHeaderValue(value: string): string {
  return value.replace(CONTROL_ALL_RE, "").replace(MULTI_SPACE_RE, " ").trim();
}

export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
