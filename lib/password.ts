/**
 * Password policy, required by the course security requirements:
 * 1 lowercase, 2 capitals, 2 numbers, 3 special characters.
 *
 * The same function is used by the form (to show the live checklist) and by the
 * server action (to refuse a weak password). The server check is the real one:
 * anything the browser says can be changed by the person using it.
 */

export type PasswordRule = {
  id: string;
  label: string;
  test: (value: string) => boolean;
};

export const PASSWORD_RULES: PasswordRule[] = [
  {
    id: "lower",
    label: "At least 1 small letter (a–z)",
    test: (v) => /[a-z]/.test(v),
  },
  {
    id: "upper",
    label: "At least 2 capital letters (A–Z)",
    test: (v) => (v.match(/[A-Z]/g) ?? []).length >= 2,
  },
  {
    id: "digit",
    label: "At least 2 numbers (0–9)",
    test: (v) => (v.match(/[0-9]/g) ?? []).length >= 2,
  },
  {
    id: "special",
    label: "At least 3 special characters (!@#$%…)",
    test: (v) => (v.match(/[^A-Za-z0-9]/g) ?? []).length >= 3,
  },
];

export function evaluatePassword(value: string) {
  const results = PASSWORD_RULES.map((rule) => ({
    id: rule.id,
    label: rule.label,
    ok: rule.test(value),
  }));

  return {
    results,
    ok: results.every((r) => r.ok),
    firstFailure: results.find((r) => !r.ok)?.label ?? null,
  };
}

/**
 * A short sentence for the interface, or null when the password is acceptable.
 */
export function passwordError(value: string): string | null {
  if (value.length === 0) return "Enter a password.";
  const { ok, firstFailure } = evaluatePassword(value);
  return ok ? null : `Password is too weak: ${firstFailure}.`;
}
