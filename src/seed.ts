import { randomBytes } from 'crypto';
import * as bip39 from 'bip39';

export type SeedLength = 12 | 18 | 24;

/**
 * BIP-39 entropy sizes in bytes for each supported mnemonic length:
 * 12 words = 128-bit entropy, 18 words = 192-bit, 24 words = 256-bit.
 */
const ENTROPY_BYTES: Record<SeedLength, number> = {
  12: 16,
  18: 24,
  24: 32,
};

/**
 * Generates a BIP-39 mnemonic seed phrase using Node's CSPRNG.
 *
 * Security notes:
 * - Entropy comes from `crypto.randomBytes`, a cryptographically secure
 *   random number generator backed by the OS's CSPRNG.
 * - The entropy buffer is zeroed out immediately after use.
 * - This function never logs, persists, or transmits the mnemonic or the
 *   entropy it was derived from — the return value is the only place the
 *   secret exists, and it is the caller's responsibility to avoid logging
 *   or persisting it further.
 */
export function generateSeedPhrase(length: SeedLength): string {
  const entropy = randomBytes(ENTROPY_BYTES[length]);
  try {
    return bip39.entropyToMnemonic(entropy);
  } finally {
    entropy.fill(0);
  }
}
