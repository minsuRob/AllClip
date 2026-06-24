import type { CipherEnvelope, WrappedKey } from "@allclip/core";
import { fromB64, getSodium, type Sodium, toB64 } from "./sodium";

const DEK_BYTES = 32;

function aeadEncrypt(
  sodium: Sodium,
  message: Uint8Array,
  key: Uint8Array,
): { ciphertext: Uint8Array; nonce: Uint8Array } {
  const nonce = sodium.randombytes_buf(
    sodium.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES,
  );
  const ciphertext = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(
    message,
    null,
    null,
    nonce,
    key,
  );
  return { ciphertext, nonce };
}

function wrapDek(sodium: Sodium, dek: Uint8Array, masterKey: Uint8Array): WrappedKey {
  const { ciphertext, nonce } = aeadEncrypt(sodium, dek, masterKey);
  return { ciphertext: toB64(sodium, ciphertext), nonce: toB64(sodium, nonce) };
}

function unwrapDek(
  sodium: Sodium,
  wrapped: WrappedKey,
  masterKey: Uint8Array,
): Uint8Array {
  return sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
    null,
    fromB64(sodium, wrapped.ciphertext),
    null,
    fromB64(sodium, wrapped.nonce),
    masterKey,
  );
}

export interface EncryptedClip {
  /** Envelope to store in the DB / send over the wire. */
  envelope: CipherEnvelope;
  /** Raw ciphertext for blobs — upload to object storage, then set blobRef. */
  blobCiphertext?: Uint8Array;
}

/**
 * Encrypt clip content. Generates a fresh per-clip data key (DEK), encrypts the
 * content under it, and wraps the DEK with the Master Key.
 *
 * - Small payloads (text/link): ciphertext is inlined in the envelope.
 * - Large payloads (image/file): pass `asBlob: true`; the envelope omits inline
 *   ciphertext and the caller uploads `blobCiphertext`, then sets `envelope.blobRef`.
 */
export async function encryptContent(
  content: Uint8Array,
  masterKey: Uint8Array,
  opts: { asBlob?: boolean } = {},
): Promise<EncryptedClip> {
  const sodium = await getSodium();
  const dek = sodium.randombytes_buf(DEK_BYTES);
  const { ciphertext, nonce } = aeadEncrypt(sodium, content, dek);

  const envelope: CipherEnvelope = {
    version: 1,
    algorithm: "xchacha20poly1305",
    dek: wrapDek(sodium, dek, masterKey),
    nonce: toB64(sodium, nonce),
  };

  if (opts.asBlob) {
    return { envelope, blobCiphertext: ciphertext };
  }
  envelope.ciphertext = toB64(sodium, ciphertext);
  return { envelope };
}

/**
 * Decrypt clip content. For inline clips, pass only the envelope. For blobs,
 * pass the downloaded ciphertext via `blobCiphertext`.
 */
export async function decryptContent(
  envelope: CipherEnvelope,
  masterKey: Uint8Array,
  blobCiphertext?: Uint8Array,
): Promise<Uint8Array> {
  const sodium = await getSodium();
  const dek = unwrapDek(sodium, envelope.dek, masterKey);

  const ciphertext = envelope.ciphertext
    ? fromB64(sodium, envelope.ciphertext)
    : blobCiphertext;
  if (!ciphertext) {
    throw new Error("No ciphertext: provide blobCiphertext for blob envelopes");
  }
  return sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
    null,
    ciphertext,
    null,
    fromB64(sodium, envelope.nonce),
    dek,
  );
}

// ── Text helpers ────────────────────────────────────────────────────────────
export async function encryptText(
  text: string,
  masterKey: Uint8Array,
): Promise<CipherEnvelope> {
  const { envelope } = await encryptContent(
    new TextEncoder().encode(text),
    masterKey,
  );
  return envelope;
}

export async function decryptText(
  envelope: CipherEnvelope,
  masterKey: Uint8Array,
): Promise<string> {
  return new TextDecoder().decode(await decryptContent(envelope, masterKey));
}

/** SHA-256 hex digest of plaintext, for idempotency / dedup keys. */
export async function contentHash(content: Uint8Array): Promise<string> {
  const sodium = await getSodium();
  return sodium.to_hex(sodium.crypto_hash_sha256(content));
}
