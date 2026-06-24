import type { Sodium } from "./sodium";

// Crockford-ish base32 without ambiguous chars (no I, L, O, U, 0, 1).
const ALPHABET = "ABCDEFGHJKMNPQRSTVWXYZ23456789";
const GROUPS = 5;
const GROUP_LEN = 5;

/**
 * Human-typeable recovery code, e.g. "K3M9P-XR4TQ-...". 25 chars of entropy
 * (~122 bits) drawn from a uniform alphabet via rejection sampling.
 */
export function generateRecoveryCode(sodium: Sodium): string {
  const total = GROUPS * GROUP_LEN;
  const chars: string[] = [];
  while (chars.length < total) {
    const byte = sodium.randombytes_buf(1)[0];
    // Reject values that would bias the modulo.
    if (byte >= 256 - (256 % ALPHABET.length)) continue;
    chars.push(ALPHABET[byte % ALPHABET.length]);
  }
  const groups: string[] = [];
  for (let i = 0; i < GROUPS; i++) {
    groups.push(chars.slice(i * GROUP_LEN, (i + 1) * GROUP_LEN).join(""));
  }
  return groups.join("-");
}

/** Normalize user-entered codes (case, spaces, dashes) before deriving a KEK. */
export function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}
