import type { KdfParams, KeyEnvelope, WrappedKey } from "@allclip/core";
import { fromB64, getSodium, type Sodium, toB64 } from "./sodium";
import { generateRecoveryCode, normalizeRecoveryCode } from "./recovery";

/** Argon2id work factors. Tuned for interactive use across mobile + desktop. */
const DEFAULT_OPS_LIMIT = 3;
const DEFAULT_MEM_LIMIT = 64 * 1024 * 1024; // 64 MiB
const MASTER_KEY_BYTES = 32;

export interface UnlockedAccount {
  envelope: KeyEnvelope;
  masterKey: Uint8Array;
  /** Only present at creation — shown to the user once, never stored server-side. */
  recoveryCode: string;
}

function freshKdf(sodium: Sodium): KdfParams {
  const salt = sodium.randombytes_buf(sodium.crypto_pwhash_SALTBYTES);
  return {
    algorithm: "argon2id",
    salt: toB64(sodium, salt),
    opsLimit: DEFAULT_OPS_LIMIT,
    memLimit: DEFAULT_MEM_LIMIT,
  };
}

/** Derive a 32-byte Key-Encryption-Key from a secret via Argon2id. */
function deriveKek(sodium: Sodium, secret: string, kdf: KdfParams): Uint8Array {
  return sodium.crypto_pwhash(
    MASTER_KEY_BYTES,
    secret,
    fromB64(sodium, kdf.salt),
    kdf.opsLimit,
    kdf.memLimit,
    sodium.crypto_pwhash_ALG_ARGON2ID13,
  );
}

/** Seal `key` under `kek` using XChaCha20-Poly1305. */
function wrap(sodium: Sodium, key: Uint8Array, kek: Uint8Array): WrappedKey {
  const nonce = sodium.randombytes_buf(
    sodium.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES,
  );
  const ciphertext = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(
    key,
    null,
    null,
    nonce,
    kek,
  );
  return { ciphertext: toB64(sodium, ciphertext), nonce: toB64(sodium, nonce) };
}

function unwrap(
  sodium: Sodium,
  wrapped: WrappedKey,
  kek: Uint8Array,
): Uint8Array {
  return sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
    null,
    fromB64(sodium, wrapped.ciphertext),
    null,
    fromB64(sodium, wrapped.nonce),
    kek,
  );
}

/**
 * Create a brand-new account's key material. Generates a stable random Master
 * Key and wraps it twice — once by the password-derived KEK, once by the
 * recovery-code-derived KEK. The server stores only the envelope.
 */
export async function createKeyEnvelope(
  password: string,
  recoveryCode?: string,
): Promise<UnlockedAccount> {
  const sodium = await getSodium();
  const masterKey = sodium.randombytes_buf(MASTER_KEY_BYTES);
  const code = recoveryCode ?? generateRecoveryCode(sodium);

  const passwordKdf = freshKdf(sodium);
  const recoveryKdf = freshKdf(sodium);
  const passwordWrap = wrap(sodium, masterKey, deriveKek(sodium, password, passwordKdf));
  const recoveryWrap = wrap(
    sodium,
    masterKey,
    deriveKek(sodium, normalizeRecoveryCode(code), recoveryKdf),
  );

  return {
    masterKey,
    recoveryCode: code,
    envelope: {
      version: 1,
      passwordWrap,
      passwordKdf,
      recoveryWrap,
      recoveryKdf,
    },
  };
}

/** Recover the Master Key on a device using the login password. */
export async function unlockWithPassword(
  envelope: KeyEnvelope,
  password: string,
): Promise<Uint8Array> {
  const sodium = await getSodium();
  return unwrap(
    sodium,
    envelope.passwordWrap,
    deriveKek(sodium, password, envelope.passwordKdf),
  );
}

/** Recover the Master Key using the recovery code (password lost). */
export async function unlockWithRecoveryCode(
  envelope: KeyEnvelope,
  recoveryCode: string,
): Promise<Uint8Array> {
  const sodium = await getSodium();
  return unwrap(
    sodium,
    envelope.recoveryWrap,
    deriveKek(sodium, normalizeRecoveryCode(recoveryCode), envelope.recoveryKdf),
  );
}

/**
 * Re-wrap an existing Master Key under a new password (password change / reset).
 * The MK is unchanged, so stored clips never need re-encryption. The recovery
 * wrap is regenerated from `recoveryCode` when provided, otherwise preserved.
 */
export async function rewrapWithNewPassword(
  masterKey: Uint8Array,
  newPassword: string,
  existing: KeyEnvelope,
  recoveryCode?: string,
): Promise<KeyEnvelope> {
  const sodium = await getSodium();
  const passwordKdf = freshKdf(sodium);
  const passwordWrap = wrap(
    sodium,
    masterKey,
    deriveKek(sodium, newPassword, passwordKdf),
  );

  let { recoveryKdf, recoveryWrap } = existing;
  if (recoveryCode) {
    recoveryKdf = freshKdf(sodium);
    recoveryWrap = wrap(
      sodium,
      masterKey,
      deriveKek(sodium, normalizeRecoveryCode(recoveryCode), recoveryKdf),
    );
  }

  return { version: 1, passwordWrap, passwordKdf, recoveryWrap, recoveryKdf };
}
