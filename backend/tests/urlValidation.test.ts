import test from "node:test";
import assert from "node:assert/strict";
import {
  sanitizeStoredHttpUrl,
  validateOptionalHttpUrl,
  validateUrlFields,
} from "../src/urlValidation";

test("accepts valid http and https URLs and preserves trimmed value", () => {
  const validUrls = [
    "https://example.com/logo.png",
    "http://localhost:5173/assets/crest.png",
    "HTTPS://cdn.example.com/images/bride.jpg?w=800&fit=cover#hero",
    "  https://your-agency.com/path  ",
  ];

  for (const input of validUrls) {
    const res = validateOptionalHttpUrl(input, "Logo URL");
    assert.equal(res.ok, true, `Expected valid URL to pass: ${input}`);
    if (res.ok) {
      assert.equal(res.value, input.trim());
    }
  }
});

test("accepts empty values as null for optional URL fields", () => {
  for (const input of [undefined, null, "", "   "]) {
    const res = validateOptionalHttpUrl(input, "Website URL");
    assert.deepEqual(res, { ok: true, value: null });
  }
});

test("rejects unsafe URL schemes", () => {
  const unsafeUrls = [
    "javascript:alert(1)",
    "JaVaScRiPt:alert(document.cookie)",
    "  javascript:void(0)  ",
    "data:text/html,<script>alert(1)</script>",
    "data:image/svg+xml;base64,PHN2Zz4=",
    "vbscript:msgbox(1)",
    "file:///etc/passwd",
    "ftp://files.example.com/a.png",
    "blob:https://example.com/1234",
    "java\tscript:alert(1)",
    "https://example.com/path\nwith-newline",
  ];

  for (const input of unsafeUrls) {
    const res = validateOptionalHttpUrl(input, "Cover image URL");
    assert.equal(res.ok, false, `Expected unsafe URL to be rejected: ${input}`);
    if (!res.ok) {
      assert.match(res.error, /^Cover image URL must /);
    }
  }
});

test("rejects malformed URLs, relative paths, non-strings, and oversized URLs", () => {
  const invalidInputs: unknown[] = [
    "not-a-url",
    "example.com/logo.png",
    "/media/images/hero.jpg",
    "//evil.example.com/logo.png",
    "http://",
    "https://",
    "https://exa mple.com",
    "http:example.com",
    12345,
    true,
    { url: "https://example.com" },
    `https://example.com/${"a".repeat(200)}`,
  ];

  for (const input of invalidInputs) {
    const res = validateOptionalHttpUrl(input, "Agency website URL", { maxLength: 191 });
    assert.equal(res.ok, false, `Expected invalid input to be rejected: ${String(input)}`);
  }
});

test("validateUrlFields validates multiple fields and stops on invalid entry", () => {
  const okRes = validateUrlFields({
    bridePhoto: { raw: "https://cdn.example.com/bride.jpg", label: "Bride photo URL" },
    groomPhoto: { raw: "", label: "Groom photo URL" },
    coverImage: { raw: undefined, label: "Cover image URL" },
    logoUrl: { raw: "http://cdn.example.com/crest.png", label: "Wedding logo URL" },
  });
  assert.deepEqual(okRes, {
    ok: true,
    values: {
      bridePhoto: "https://cdn.example.com/bride.jpg",
      groomPhoto: null,
      coverImage: null,
      logoUrl: "http://cdn.example.com/crest.png",
    },
  });

  const failRes = validateUrlFields({
    bridePhoto: { raw: "https://cdn.example.com/bride.jpg", label: "Bride photo URL" },
    groomPhoto: { raw: "javascript:alert(1)", label: "Groom photo URL" },
  });
  assert.equal(failRes.ok, false);
  if (!failRes.ok) {
    assert.match(failRes.error, /^Groom photo URL must /);
  }
});

test("sanitizeStoredHttpUrl preserves safe URLs and strips unsafe or malformed stored values", () => {
  assert.equal(sanitizeStoredHttpUrl("https://cdn.example.com/a.png"), "https://cdn.example.com/a.png");
  assert.equal(sanitizeStoredHttpUrl("http://cdn.example.com/a.png"), "http://cdn.example.com/a.png");
  assert.equal(sanitizeStoredHttpUrl("javascript:alert(1)"), null);
  assert.equal(sanitizeStoredHttpUrl("data:text/html,hi"), null);
  assert.equal(sanitizeStoredHttpUrl("not-a-url"), null);
  assert.equal(sanitizeStoredHttpUrl(null), null);
});
