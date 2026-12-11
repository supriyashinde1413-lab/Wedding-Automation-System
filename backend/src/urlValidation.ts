const SAFE_HTTP_PROTOCOLS = new Set(["http:", "https:"]);
const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;

export interface UrlValidationOptions {
  maxLength?: number;
}

export type UrlValidationResult =
  | { ok: true; value: string | null }
  | { ok: false; error: string };

/**
 * Validates an optional user-provided external URL, allowing only http: and https:
 * schemes and rejecting unsafe schemes (javascript:, data:, vbscript:, file:, etc.)
 * or malformed URLs.
 */
export function validateOptionalHttpUrl(
  raw: unknown,
  fieldLabel: string,
  options: UrlValidationOptions = {}
): UrlValidationResult {
  if (raw === undefined || raw === null) {
    return { ok: true, value: null };
  }

  if (typeof raw !== "string") {
    return { ok: false, error: `${fieldLabel} must be a valid http(s) URL` };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }

  const maxLength = options.maxLength ?? 2048;
  if (trimmed.length > maxLength) {
    return { ok: false, error: `${fieldLabel} must be ${maxLength} characters or fewer` };
  }

  if (CONTROL_CHAR_REGEX.test(trimmed) || !/^https?:\/\//i.test(trimmed)) {
    return { ok: false, error: `${fieldLabel} must use a valid http:// or https:// URL` };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: `${fieldLabel} must be a valid http(s) URL` };
  }

  if (!SAFE_HTTP_PROTOCOLS.has(parsed.protocol) || !parsed.hostname) {
    return { ok: false, error: `${fieldLabel} must use http:// or https://` };
  }

  return { ok: true, value: trimmed };
}

/**
 * Validates a map of optional URL fields, returning the first validation error
 * or the sanitized URL values keyed by field name.
 */
export function validateUrlFields<K extends string>(
  fields: Record<K, { raw: unknown; label: string; maxLength?: number }>
): { ok: true; values: Record<K, string | null> } | { ok: false; error: string } {
  const values = {} as Record<K, string | null>;
  for (const key of Object.keys(fields) as K[]) {
    const { raw, label, maxLength } = fields[key];
    const result = validateOptionalHttpUrl(raw, label, { maxLength });
    if (!result.ok) {
      return result;
    }
    values[key] = result.value;
  }
  return { ok: true, values };
}

/**
 * Ensures already-stored URLs returned to clients use safe http(s) schemes.
 */
export function sanitizeStoredHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const result = validateOptionalHttpUrl(value, "URL");
  return result.ok ? result.value : null;
}
