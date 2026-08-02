import * as bip39 from 'bip39';
import { generateSeedPhrase, SeedLength } from '../src/seed';

describe('generateSeedPhrase', () => {
  const cases: Array<[SeedLength, number]> = [
    [12, 12],
    [18, 18],
    [24, 24],
  ];

  it.each(cases)('generates a valid %i-word BIP-39 mnemonic', (length, expectedWordCount) => {
    const mnemonic = generateSeedPhrase(length);
    const words = mnemonic.trim().split(' ');

    expect(words).toHaveLength(expectedWordCount);
    expect(bip39.validateMnemonic(mnemonic)).toBe(true);
  });

  it('produces different mnemonics on successive calls', () => {
    const first = generateSeedPhrase(12);
    const second = generateSeedPhrase(12);

    expect(first).not.toBe(second);
  });

  it('only ever returns words from the official BIP-39 wordlist', () => {
    const wordlist = new Set(bip39.wordlists.english);
    const mnemonic = generateSeedPhrase(24);

    for (const word of mnemonic.split(' ')) {
      expect(wordlist.has(word)).toBe(true);
    }
  });
});
